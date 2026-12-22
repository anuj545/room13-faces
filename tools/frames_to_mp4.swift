// swift tools/frames_to_mp4.swift <framesDir> <prefix> <fps> <out.mp4>   (macOS only, no ffmpeg needed)
import AVFoundation
import AppKit
let a = CommandLine.arguments; let dir = URL(fileURLWithPath: a[1]); let fps = Int32(a[3])!; let out = URL(fileURLWithPath: a[4])
let files = try FileManager.default.contentsOfDirectory(at: dir, includingPropertiesForKeys: nil).filter { $0.lastPathComponent.hasPrefix(a[2]) }.sorted { $0.lastPathComponent < $1.lastPathComponent }
func cg(_ u: URL) -> CGImage? { NSImage(contentsOf: u)?.cgImage(forProposedRect: nil, context: nil, hints: nil) }
let first = cg(files[0])!; let k = min(1.0, 1280.0 / Double(first.width)); let w = Int(Double(first.width) * k) / 2 * 2, h = Int(Double(first.height) * k) / 2 * 2
try? FileManager.default.removeItem(at: out)
let wr = try AVAssetWriter(outputURL: out, fileType: .mp4)
let inp = AVAssetWriterInput(mediaType: .video, outputSettings: [AVVideoCodecKey: AVVideoCodecType.h264, AVVideoWidthKey: w, AVVideoHeightKey: h, AVVideoCompressionPropertiesKey: [AVVideoAverageBitRateKey: 2_400_000]])
let ad = AVAssetWriterInputPixelBufferAdaptor(assetWriterInput: inp, sourcePixelBufferAttributes: [kCVPixelBufferPixelFormatTypeKey as String: kCVPixelFormatType_32ARGB, kCVPixelBufferWidthKey as String: w, kCVPixelBufferHeightKey as String: h])
wr.add(inp); wr.startWriting(); wr.startSession(atSourceTime: .zero)
for (i, f) in files.enumerated() { autoreleasepool {
  while !inp.isReadyForMoreMediaData { usleep(2000) }
  guard let im = cg(f) else { return }; var pb: CVPixelBuffer?; CVPixelBufferPoolCreatePixelBuffer(nil, ad.pixelBufferPool!, &pb); let b = pb!
  CVPixelBufferLockBaseAddress(b, []); let c = CGContext(data: CVPixelBufferGetBaseAddress(b), width: w, height: h, bitsPerComponent: 8, bytesPerRow: CVPixelBufferGetBytesPerRow(b), space: CGColorSpaceCreateDeviceRGB(), bitmapInfo: CGImageAlphaInfo.noneSkipFirst.rawValue)!
  c.draw(im, in: CGRect(x: 0, y: 0, width: w, height: h)); CVPixelBufferUnlockBaseAddress(b, []); ad.append(b, withPresentationTime: CMTime(value: Int64(i), timescale: fps)) } }
inp.markAsFinished(); let s = DispatchSemaphore(value: 0); wr.finishWriting { s.signal() }; s.wait(); print("wrote", out.path, files.count, "frames", wr.status == .completed ? "ok" : "\(String(describing: wr.error))")
