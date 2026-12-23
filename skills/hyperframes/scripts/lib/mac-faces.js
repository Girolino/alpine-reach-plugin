// Alpine Reach addition. Finds faces in pictures with macOS itself (Vision).
// Reads `count` grey pictures of `width` by `height` bytes from the pipe and prints one entry per picture:
// [[left, top, width, height], ...] from 0 to 1, or null when it could not look.
ObjC.import("Vision");
ObjC.import("Foundation");
function run([width, height, count]) {
  const size = width * height;
  const all = $.NSFileHandle.fileHandleWithStandardInput.readDataToEndOfFile;
  const header = $(`P5\n${width} ${height}\n255\n`).dataUsingEncoding($.NSASCIIStringEncoding);
  const answers = [];
  for (let k = 0; k < count; k++) {
    const picture = $.NSMutableData.dataWithData(header);
    picture.appendData(all.subdataWithRange($.NSMakeRange(k * size, size)));
    const request = $.VNDetectFaceRectanglesRequest.alloc.init;
    const handler = $.VNImageRequestHandler.alloc.initWithDataOptions(picture, $());
    if (!handler.performRequestsError($([request]), null)) {
      answers.push(null);
      continue;
    }
    const found = request.results;
    const boxes = [];
    for (let i = 0; i < found.count; i++) {
      const { origin, size: box } = found.objectAtIndex(i).boundingBox;
      boxes.push([origin.x, 1 - origin.y - box.height, box.width, box.height]);
    }
    answers.push(boxes);
  }
  return JSON.stringify(answers);
}
