"""Project a rectified product face onto one decoded BGR video frame."""

import cv2 as cv
import numpy as np


def _subdivide(grid):
    # Interpolate measured knots exactly. Extrapolate both ends along the seam.
    pad = np.concatenate((2 * grid[:1] - grid[1:2], grid, 2 * grid[-1:] - grid[-2:-1]))
    mid = (9 * (pad[1:-2] + pad[2:-1]) - pad[:-3] - pad[3:]) / 16
    result = np.empty((2 * len(grid) - 1, *grid.shape[1:]), np.float32)
    result[::2], result[1::2] = grid, mid
    return result


def _coverage(local, uv, mapping, inside):
    """Fractional edge coverage from distance to the projected perimeter."""
    def ring(points):
        return np.concatenate((points[0], points[1:, -1], points[-1, -2::-1], points[-2:0:-1, 0]))

    outline, tex = ring(local), ring(uv)
    coverage = inside.astype(np.float32)
    nearest = np.full(inside.shape, .5, np.float32)
    for k, end in enumerate(outline):
        start = outline[k - 1]
        left, top = np.maximum(0, np.floor(np.minimum(start, end) - .5)).astype(int)
        right, bottom = np.minimum(inside.shape[::-1], np.ceil(np.maximum(start, end) + 1)).astype(int)
        if right <= left or bottom <= top:
            continue
        area = np.s_[top:bottom, left:right]
        y, x = np.mgrid[area].astype(np.float32)
        dx, dy = end - start
        t = np.clip(((x - start[0]) * dx + (y - start[1]) * dy) / (dx*dx + dy*dy), 0, 1)
        d = np.hypot(x - start[0] - dx*t, y - start[1] - dy*t)
        closer = d < nearest[area]
        nearest[area][closer] = d[closer]
        coverage[area][closer] = .5 + np.where(inside[area][closer], 1, -1) * d[closer]
        outside = closer & ~inside[area]
        mapping[area][outside] = tex[k-1] + t[outside, None] * (tex[k] - tex[k-1])
    return coverage


def _map(grid, width, height, shape, radius):
    """Map pixel centres back to artwork. Reject folded cells before clipping."""
    planar = grid.shape[:2] == (2, 2)
    if not planar:
        for _ in range(2):
            grid = _subdivide(_subdivide(grid).transpose(1, 0, 2)).transpose(1, 0, 2)
    rows, cols = grid.shape[:2]
    cells = np.stack((grid[:-1, :-1], grid[:-1, 1:], grid[1:, 1:], grid[1:, :-1]), 2)
    edges = np.roll(cells, -1, axis=2) - cells
    dx, dy = edges[..., 0], edges[..., 1]
    winding = dx * np.roll(dy, -1, axis=2) - dy * np.roll(dx, -1, axis=2)
    if not np.all(winding > 0):
        raise ValueError("Folded or reversed surface. Split visible faces and recheck pins.")

    low = np.floor(grid.min((0, 1))).astype(int)
    high = np.ceil(grid.max((0, 1))).astype(int) + 1
    x0, y0 = np.maximum(low - radius, 0)
    x1, y1 = np.minimum(high + radius, shape[1::-1])
    if x1 <= x0 or y1 <= y0:
        raise ValueError("Surface outside the frame. Skip invisible frames explicitly.")
    roi = np.s_[y0:y1, x0:x1]
    local = grid - np.array([x0 - radius, y0 - radius], np.float32)
    size = (y1 - y0 + 2*radius, x1 - x0 + 2*radius)
    u, v = np.meshgrid(np.linspace(0, width - 1, cols), np.linspace(0, height - 1, rows))
    uv = np.stack((u, v), -1).astype(np.float32)
    if planar:
        transform = cv.getPerspectiveTransform(local.reshape(4, 2), uv.reshape(4, 2))
        pixels = np.indices(size, dtype=np.float32)[::-1].transpose(1, 2, 0).copy()
        mapping = cv.perspectiveTransform(pixels, transform)
        inside = np.ones(size, bool)
        for start, (vx, vy) in zip(cells[0, 0], edges[0, 0]):
            x, y = start - [x0 - radius, y0 - radius]
            inside &= vx * (pixels[..., 1] - y) >= vy * (pixels[..., 0] - x)
        return roi, mapping, _coverage(local, uv, mapping, inside)

    # A shared inverse map avoids blending twice along triangle boundaries.
    mapping = np.full((*size, 2), -10, np.float32)
    for j in range(rows - 1):
        for i in range(cols - 1):
            for tri in ([0, 1, 3], [0, 3, 2]):
                xyz = local[j:j+2, i:i+2].reshape(4, 2)[tri]
                texture = uv[j:j+2, i:i+2].reshape(4, 2)[tri]
                left, top = np.maximum(0, np.floor(xyz.min(0))).astype(int)
                right, bottom = np.minimum(size[::-1], np.ceil(xyz.max(0)) + 1).astype(int)
                if left >= right or top >= bottom:
                    continue
                y, x = np.mgrid[top:bottom, left:right]
                points = np.stack((x, y), -1) - xyz[0]
                weights = points @ np.linalg.inv((xyz[1:] - xyz[0]).astype(float))
                inside = (weights.min(-1) >= -1e-6) & (weights.sum(-1) <= 1.000001)
                mapping[top:bottom, left:right][inside] = (
                    texture[0] + weights[inside] @ (texture[1:] - texture[0])
                )
    return roi, mapping, _coverage(local, uv, mapping, mapping[..., 0] > -1)


def composite(frame, artwork, pins, *, clean=None, erase=None, holdout=None,
              light=None, softness=0.65):
    """Return an edited copy. Masks use 0 to 1. Lighting uses 1 for neutral."""
    if frame.dtype != np.uint8 or frame.ndim != 3 or frame.shape[2] != 3:
        raise ValueError("Expected a uint8 BGR frame")
    if (artwork.dtype != np.uint8 or artwork.ndim != 3 or
            artwork.shape[2] not in (3, 4) or min(artwork.shape[:2]) < 2):
        raise ValueError("Expected uint8 BGR or BGRA reference artwork")
    grid = np.asarray(pins, np.float32)
    if (grid.ndim != 3 or grid.shape[2] != 2 or min(grid.shape[:2]) < 2 or
            not np.isfinite(grid).all() or not np.isfinite(softness) or softness < 0):
        raise ValueError("Check the pin grid and softness")
    if (clean is None) != (erase is None):
        raise ValueError("Provide both a clean frame and an erase matte")
    if clean is not None and (clean.shape != frame.shape or clean.dtype != frame.dtype):
        raise ValueError("Clean frame must match source")
    for mask in (erase, holdout):
        if mask is not None and (mask.shape != frame.shape[:2] or
                                 not (0 <= mask.min() and mask.max() <= 1)):
            raise ValueError("Use full frame masks in the range 0 to 1")
    if light is not None and (light.shape not in (frame.shape, frame.shape[:2]) or
                              not np.isfinite(light).all() or light.min() < 0):
        raise ValueError("Expected a finite nonnegative full frame light map")

    h, w = artwork.shape[:2]
    radius = int(np.ceil(4 * softness))
    roi, mapping, coverage = _map(grid, w, h, frame.shape, radius)
    alpha = (artwork[:, :, 3:4].astype(np.float32) / 255 if artwork.shape[2] == 4
             else np.ones((h, w, 1), np.float32))
    premult = np.concatenate((artwork[:, :, :3] * alpha, alpha), axis=2)
    layer = cv.remap(premult, mapping, None, cv.INTER_LINEAR, borderMode=cv.BORDER_REPLICATE)
    layer *= coverage[..., None]
    if softness:
        side = 2 * radius + 1
        layer = cv.GaussianBlur(layer, (side, side), softness, borderType=cv.BORDER_CONSTANT)
        layer = layer[radius:-radius, radius:-radius]
    if light is not None:
        factor = light[roi]
        layer[:, :, :3] *= factor[..., None] if factor.ndim == 2 else factor

    result = frame.astype(np.float32)
    if clean is not None:
        result += (clean - result) * erase[..., None]
    result[roi] = result[roi] * (1 - layer[:, :, 3:]) + layer[:, :, :3]
    if holdout is not None:
        result += (frame - result) * holdout[..., None]
    return np.rint(result.clip(0, 255)).astype(np.uint8)


def track(previous, current, pins, tolerance=1.0):
    """Propose adjacent frame positions. Rejected pins are NaN for manual placement."""
    grid = np.asarray(pins, np.float32)
    if (grid.ndim != 3 or grid.shape[2] != 2 or min(grid.shape[:2]) < 2
            or not np.isfinite(grid).all() or previous.shape != current.shape):
        raise ValueError("Use a complete grid and equal sized adjacent frames")
    a, b = (cv.cvtColor(f, cv.COLOR_BGR2GRAY) for f in (previous, current))
    p = np.ascontiguousarray(grid.reshape(-1, 1, 2))
    options = dict(winSize=(25, 25), maxLevel=3)
    q, forward, _ = cv.calcOpticalFlowPyrLK(a, b, p, None, **options)
    back, reverse, _ = cv.calcOpticalFlowPyrLK(b, a, q, None, **options)
    error = np.linalg.norm(back - p, axis=2)
    ok = (forward > 0) & (reverse > 0) & (error <= tolerance)
    for points in (p, q):
        ok &= (points >= 0).all(axis=2) & (points < a.shape[::-1]).all(axis=2)
    q[~ok] = np.nan
    return q.reshape(grid.shape)
