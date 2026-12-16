"""Compare exact decoded timing and encoded audio in two local video files."""

import hashlib
import sys
from fractions import Fraction
from pathlib import Path

import av


def evidence(path):
    if not Path(path).is_file():
        raise ValueError(f"Expected a local file: {path}")
    with av.open(str(path)) as media:
        if len(media.streams.video) != 1:
            raise ValueError("Select the intended video stream explicitly for multi-video containers")
        video = media.streams.video[0]
        result = {"container duration": media.duration,
                  "video duration": None if video.duration is None else video.duration * video.time_base,
                  "dimensions": (video.width, video.height),
                  "pixel aspect": video.sample_aspect_ratio,
                  "colour": (video.color_range, video.color_primaries, video.color_trc, video.colorspace)}
        audio = list(media.streams.audio)
        result["audio formats"] = [(s.codec_context.name, s.rate, s.layout.name, s.codec_context.extradata) for s in audio]
        hashes = {s.index: hashlib.sha256() for s in audio}
        timing = hashlib.sha256()
        count = 0
        display = hashlib.sha256()
        for packet in media.demux([video, *audio]):
            if packet.stream.index in hashes:
                if packet.size:
                    stamp(hashes[packet.stream.index], packet, packet.size)
                    digest = hashes[packet.stream.index]
                    trim = packet.get_sidedata("skip_samples")
                    digest.update(bytes(trim)[:8].ljust(8, bytes(1)))
                    digest.update(bytes(packet))
            else:
                for frame in packet.decode():
                    stamp(timing, frame, count)
                    matrix = next((bytes(data) for kind, data in frame.side_data.items()
                                   if kind.name == "DISPLAYMATRIX"), b"")
                    properties = (frame.width, frame.height, frame.color_range, frame.color_primaries,
                                  frame.color_trc, frame.colorspace, frame.rotation, matrix)
                    display.update(repr(properties).encode())
                    count += 1
        if not count:
            raise ValueError("No decoded video frames")
        result.update(frames=count, display=display.hexdigest(), timeline=timing.hexdigest(),
                      audio=[h.hexdigest() for h in hashes.values()])
        return result


def stamp(digest, item, size):
    if item.pts is None or not item.time_base:
        raise ValueError("Missing presentation timestamp")
    scale = Fraction(item.time_base)
    duration = getattr(item, "duration", None)
    duration = duration * scale if duration is not None else None
    digest.update(f"{item.pts * scale},{duration},{size}|".encode())


def verify(source, output):
    if Path(source).samefile(output):
        raise ValueError("Expected a separate export")
    before, after = evidence(source), evidence(output)
    changes = [key for key in before if before[key] != after[key]]
    if changes:
        raise ValueError("Export differs in " + ", ".join(changes))
    print(f"Matched {before['frames']} frames and {len(before['audio'])} audio streams. "
          "Review the image and motion separately.")
    if before["container duration"] is None or before["video duration"] is None:
        print("Duration metadata incomplete. Check the final presentation interval manually.")


if __name__ == "__main__":
    if len(sys.argv) != 3:
        raise SystemExit("Usage: python verify.py ORIGINAL EXPORT")
    verify(*sys.argv[1:])
