import unittest

import cv2 as cv
import numpy as np

from surface import composite, track


class SurfaceTest(unittest.TestCase):
    def test_curved_face_with_transparent_ink_and_a_hand(self):
        frame = np.full((100, 120, 3), 40, np.uint8)
        plate = frame.copy()
        frame[35:46, 30:45] = 212
        frame[53:69, 66:75] = [34, 97, 165]
        erase = np.zeros(frame.shape[:2], np.float32)
        erase[35:46, 30:45] = 1
        hand = np.zeros_like(erase)
        hand[53:69, 66:75] = 1
        art = np.zeros((81, 101, 4), np.uint8)
        art[35:46] = [200, 160, 100, 255]
        grid = [[(10, 10), (60, 10), (110, 10)], [(10, 50), (60, 62), (110, 50)],
                [(10, 90), (60, 90), (110, 90)]]
        result = composite(frame, art, grid, clean=plate, erase=erase, holdout=hand,
                           light=np.full_like(erase, 0.75), softness=0)
        np.testing.assert_array_equal(result[62, 60], [150, 120, 75])
        np.testing.assert_array_equal(result[40, 35], [40, 40, 40])
        np.testing.assert_array_equal(result[hand == 1], frame[hand == 1])
        np.testing.assert_array_equal(result[:8], frame[:8])
        self.assertEqual(frame[40, 35, 0], 212)

    def test_rotated_box_and_reversed_face(self):
        frame = np.zeros((80, 80, 3), np.uint8)
        art = np.zeros((23, 41, 3), np.uint8)
        art[:11, :18] = 210
        grid = [[(60, 10), (60, 70)], [(20, 10), (20, 70)]]
        result = composite(frame, art, grid, softness=0)
        self.assertEqual(result[18, 50, 0], 210)
        self.assertEqual(result[60, 50, 0], 0)
        with self.assertRaises(ValueError):
            composite(frame, art, grid[::-1])

    def test_horizon_crop_and_fractional_coverage(self):
        black = np.zeros((90, 100, 3), np.uint8)
        white = np.full((31, 31, 3), 255, np.uint8)
        steep = [[(45, 30), (55, 30)], [(10, 44), (90, 44)]]
        self.assertEqual(composite(black, white, steep, softness=0)[28].max(), 0)
        wide = [[(-20, -20), (120, -20)], [(-20, 110), (120, 110)]]
        self.assertEqual(composite(black, white, wide, softness=3).min(), 255)
        pins = np.float32([[(20, 10), (50, 10), (80, 10)], [(20, 60), (50, 60), (80, 60)]])
        a = composite(black, white, pins)
        b = composite(black, white, pins + [0.01, 0])
        self.assertLessEqual(cv.absdiff(a, b).max(), 4)

    def test_motion_and_lost_texture(self):
        previous = np.random.default_rng(7).integers(0, 256, (200, 260, 3), dtype=np.uint8)
        current = cv.warpAffine(previous, np.float32([[1, 0, 4], [0, 1, 3]]), (260, 200))
        pins = np.float32([[(60, 60), (175, 60)], [(60, 135), (175, 135)]])
        np.testing.assert_allclose(track(previous, current, pins), pins + [4, 3], atol=0.2)
        blank = np.zeros_like(previous)
        self.assertTrue(np.isnan(track(blank, blank, pins)).all())


if __name__ == "__main__":
    unittest.main()
