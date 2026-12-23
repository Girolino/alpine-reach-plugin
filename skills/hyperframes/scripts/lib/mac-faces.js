// Alpine Reach addition. Finds faces in pictures with macOS itself (Vision).
// Prints one entry per picture: [[left, top, width, height], ...] from 0 to 1, or null when it could not look.
ObjC.import("Vision");
ObjC.import("Foundation");
function run(files) {
  return JSON.stringify(
    files.map((file) => {
      const request = $.VNDetectFaceRectanglesRequest.alloc.init;
      const handler = $.VNImageRequestHandler.alloc.initWithURLOptions($.NSURL.fileURLWithPath(file), $());
      if (!handler.performRequestsError($([request]), null)) return null;
      const found = request.results;
      const boxes = [];
      for (let i = 0; i < found.count; i++) {
        const { origin, size } = found.objectAtIndex(i).boundingBox;
        boxes.push([origin.x, 1 - origin.y - size.height, size.width, size.height]);
      }
      return boxes;
    }),
  );
}
