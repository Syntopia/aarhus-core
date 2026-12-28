// The encoder of macOS itself: H.264 and AAC, nothing to install. Built and run by scripts/film.mjs.
//   encode picture out.mp4 width height fps bits     raw RGBA pictures on standard input
//   encode join picture.mp4 sound.wav out.mp4        puts the sound to it (AAC) and the index first; the picture is not encoded again
import AVFoundation
import Accelerate
let a = CommandLine.arguments
func stop(_ s: String) -> Never { FileHandle.standardError.write((s + "\n").data(using: .utf8)!); exit(1) }
func finish(_ w: AVAssetWriter) { let done = DispatchSemaphore(value: 0); w.finishWriting { done.signal() }; done.wait(); if w.status != .completed { stop("Could not finish: \(String(describing: w.error))") } }
func full(_ p: UnsafeMutableRawPointer, _ n: Int) -> Bool { var at = 0; while at < n { let r = read(0, p + at, n - at); if r <= 0 { return false }; at += r }; return true }

if a.count == 7, a[1] == "picture" {
  let out = URL(fileURLWithPath: a[2]), W = Int(a[3])!, H = Int(a[4])!, fps = Int32(a[5])!, bits = Int(a[6])!
  try? FileManager.default.removeItem(at: out); let w = try AVAssetWriter(outputURL: out, fileType: .mp4)
  // Rec. 709 is what players and LinkedIn take a video of this size for
  let input = AVAssetWriterInput(mediaType: .video, outputSettings: [AVVideoCodecKey: AVVideoCodecType.h264, AVVideoWidthKey: W, AVVideoHeightKey: H,
    AVVideoColorPropertiesKey: [AVVideoColorPrimariesKey: AVVideoColorPrimaries_ITU_R_709_2, AVVideoTransferFunctionKey: AVVideoTransferFunction_ITU_R_709_2, AVVideoYCbCrMatrixKey: AVVideoYCbCrMatrix_ITU_R_709_2],
    AVVideoCompressionPropertiesKey: [AVVideoAverageBitRateKey: bits, AVVideoProfileLevelKey: AVVideoProfileLevelH264HighAutoLevel, AVVideoH264EntropyModeKey: AVVideoH264EntropyModeCABAC, AVVideoExpectedSourceFrameRateKey: Int(fps), AVVideoMaxKeyFrameIntervalKey: Int(fps) * 2, AVVideoAllowFrameReorderingKey: true] as [String: Any]])
  input.expectsMediaDataInRealTime = false; input.mediaTimeScale = fps * 100
  let ad = AVAssetWriterInputPixelBufferAdaptor(assetWriterInput: input, sourcePixelBufferAttributes: [kCVPixelBufferPixelFormatTypeKey as String: kCVPixelFormatType_32BGRA, kCVPixelBufferWidthKey as String: W, kCVPixelBufferHeightKey as String: H, kCVPixelBufferIOSurfacePropertiesKey as String: [:] as [String: Any]])
  w.add(input); if !w.startWriting() { stop("Could not start: \(String(describing: w.error))") }; w.startSession(atSourceTime: .zero)
  let raw = UnsafeMutableRawPointer.allocate(byteCount: W * H * 4, alignment: 64); var n: Int64 = 0
  while full(raw, W * H * 4) { try autoreleasepool {
    while !input.isReadyForMoreMediaData { if w.status != .writing { stop("The encoder stopped: \(String(describing: w.error))") }; usleep(500) }
    var b: CVPixelBuffer?; CVPixelBufferPoolCreatePixelBuffer(nil, ad.pixelBufferPool!, &b); guard let b = b else { stop("No room for a picture") }
    CVBufferSetAttachment(b, kCVImageBufferColorPrimariesKey, kCVImageBufferColorPrimaries_ITU_R_709_2, .shouldPropagate); CVBufferSetAttachment(b, kCVImageBufferTransferFunctionKey, kCVImageBufferTransferFunction_ITU_R_709_2, .shouldPropagate); CVBufferSetAttachment(b, kCVImageBufferYCbCrMatrixKey, kCVImageBufferYCbCrMatrix_ITU_R_709_2, .shouldPropagate)
    CVPixelBufferLockBaseAddress(b, []); var s = vImage_Buffer(data: raw, height: UInt(H), width: UInt(W), rowBytes: W * 4), d = vImage_Buffer(data: CVPixelBufferGetBaseAddress(b), height: UInt(H), width: UInt(W), rowBytes: CVPixelBufferGetBytesPerRow(b)); vImagePermuteChannels_ARGB8888(&s, &d, [2, 1, 0, 3], 0); CVPixelBufferUnlockBaseAddress(b, [])
    if !ad.append(b, withPresentationTime: CMTime(value: n, timescale: fps)) { stop("A picture was refused: \(String(describing: w.error))") }; n += 1 } }
  input.markAsFinished(); w.endSession(atSourceTime: CMTime(value: n, timescale: fps)); finish(w); print("\(n) pictures")
} else if a.count == 5, a[1] == "join" {
  let v = AVURLAsset(url: URL(fileURLWithPath: a[2])), s = AVURLAsset(url: URL(fileURLWithPath: a[3])), out = URL(fileURLWithPath: a[4]); try? FileManager.default.removeItem(at: out)
  let gate = DispatchSemaphore(value: 0)
  Task { do {
    let vt = try await v.loadTracks(withMediaType: .video)[0], st = try await s.loadTracks(withMediaType: .audio)[0], hint = try await vt.load(.formatDescriptions)[0]
    let w = try AVAssetWriter(outputURL: out, fileType: .mp4); w.shouldOptimizeForNetworkUse = true
    let vr = try AVAssetReader(asset: v), sr = try AVAssetReader(asset: s), vo = AVAssetReaderTrackOutput(track: vt, outputSettings: nil), so = AVAssetReaderTrackOutput(track: st, outputSettings: [AVFormatIDKey: kAudioFormatLinearPCM, AVLinearPCMBitDepthKey: 32, AVLinearPCMIsFloatKey: true, AVLinearPCMIsBigEndianKey: false, AVLinearPCMIsNonInterleaved: false]); vr.add(vo); sr.add(so)
    let vi = AVAssetWriterInput(mediaType: .video, outputSettings: nil, sourceFormatHint: hint), si = AVAssetWriterInput(mediaType: .audio, outputSettings: [AVFormatIDKey: kAudioFormatMPEG4AAC, AVSampleRateKey: 48000, AVNumberOfChannelsKey: 2, AVEncoderBitRateKey: 256000]); w.add(vi); w.add(si)
    guard vr.startReading(), sr.startReading(), w.startWriting() else { stop("Could not join: \(String(describing: w.error))") }; w.startSession(atSourceTime: .zero)
    let g = DispatchGroup(); for (i, o, q) in [(vi, vo, "v"), (si, so, "s")] { g.enter(); i.requestMediaDataWhenReady(on: DispatchQueue(label: q)) { while i.isReadyForMoreMediaData { if let b = o.copyNextSampleBuffer() { if CMSampleBufferGetNumSamples(b) == 0 { continue }; if !i.append(b) { stop("Could not join: \(String(describing: w.error))") } } else { i.markAsFinished(); g.leave(); return } } } }
    g.notify(queue: .global()) { withExtendedLifetime((vr, sr)) { finish(w) }; gate.signal() } // the readers must live until then
  } catch { stop("\(error)") } }
  gate.wait()
} else { stop("See the first lines of encode.swift") }
