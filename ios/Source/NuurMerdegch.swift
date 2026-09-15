import ARKit
import Combine
import simd

/// ARKit-ийн нүүр мөрдөлтийг уншиж, туршилтад хэрэгтэй үзүүлэлтийг гаргана.
///
/// Гол зорилго нь хоёр асуултад хариулах:
///   1. Хөндлөвчийн зайд (60–80 см) мөрдөлт ажиллах уу
///   2. Харанхуйд ажиллах уу — TrueDepth нь IR тул ажиллах ёстой
@MainActor
final class NuurMerdegch: NSObject, ObservableObject {
    @Published var demjihgui = false        // төхөөрөмж нүүр мөрдөлт дэмжихгүй
    @Published var ajillaj = false
    @Published var nuurOlson = false

    @Published var zuunNud: Float = 0       // eyeBlinkLeft  0..1 (1 = анилттай)
    @Published var baruunNud: Float = 0     // eyeBlinkRight
    @Published var amNeelt: Float = 0       // jawOpen
    @Published var zuunJiiles: Float = 0    // eyeSquintLeft — ядрахад нүд жийлийдэг

    @Published var zai: Float = 0           // камераас нүүр хүртэл, метр
    @Published var gerel: Double = 0        // орчны гэрэлтүүлэг, люмен
    @Published var ilreltHuv: Int = 0       // сүүлийн 100 фрэймийн хэдэд мөрдөгдсөн
    @Published var fps: Int = 0

    private let session = ARSession()
    private var tuuh: [Bool] = []
    private var suuliinTsag = CACurrentMediaTime()
    private var fpsDund: Double = 0

    override init() {
        super.init()
        session.delegate = self
    }

    func ehluuleh() {
        guard ARFaceTrackingConfiguration.isSupported else {
            demjihgui = true
            return
        }
        let tohirgoo = ARFaceTrackingConfiguration()
        tohirgoo.maximumNumberOfTrackedFaces = 1
        // Гэрэлтүүлгийн үнэлгээ — харанхуйн туршилтад хэрэгтэй
        tohirgoo.isLightEstimationEnabled = true
        session.run(tohirgoo, options: [.resetTracking, .removeExistingAnchors])
        ajillaj = true
    }

    func zogsooh() {
        session.pause()
        ajillaj = false
        nuurOlson = false
    }
}

extension NuurMerdegch: ARSessionDelegate {
    nonisolated func session(_ session: ARSession, didUpdate frame: ARFrame) {
        let gerelUtga = frame.lightEstimate?.ambientIntensity ?? 0
        let camera = frame.camera.transform.columns.3

        // Мөрдөгдөж буй нүүр. isTracked нь түр алдагдсан үед false болно.
        let nuur = frame.anchors
            .compactMap { $0 as? ARFaceAnchor }
            .first { $0.isTracked }

        var utga: (Float, Float, Float, Float, Float)? = nil
        if let n = nuur {
            let bs = n.blendShapes
            let f = n.transform.columns.3
            let zaiUtga = simd_distance(
                SIMD3(camera.x, camera.y, camera.z),
                SIMD3(f.x, f.y, f.z)
            )
            utga = (
                bs[.eyeBlinkLeft]?.floatValue ?? 0,
                bs[.eyeBlinkRight]?.floatValue ?? 0,
                bs[.jawOpen]?.floatValue ?? 0,
                bs[.eyeSquintLeft]?.floatValue ?? 0,
                zaiUtga
            )
        }

        Task { @MainActor in
            self.shinechleh(gerel: gerelUtga, utga: utga)
        }
    }

    nonisolated func session(_ session: ARSession, didFailWithError error: Error) {
        Task { @MainActor in self.ajillaj = false }
    }
}

private extension NuurMerdegch {
    func shinechleh(gerel: Double, utga: (Float, Float, Float, Float, Float)?) {
        self.gerel = gerel

        tuuh.append(utga != nil)
        if tuuh.count > 100 { tuuh.removeFirst() }
        ilreltHuv = Int(100.0 * Double(tuuh.filter { $0 }.count) / Double(tuuh.count))

        if let u = utga {
            nuurOlson = true
            zuunNud = u.0
            baruunNud = u.1
            amNeelt = u.2
            zuunJiiles = u.3
            zai = u.4
        } else {
            nuurOlson = false
        }

        let odoo = CACurrentMediaTime()
        let zuruu = odoo - suuliinTsag
        suuliinTsag = odoo
        if zuruu > 0 {
            fpsDund = fpsDund == 0 ? 1 / zuruu : fpsDund * 0.9 + (1 / zuruu) * 0.1
            fps = Int(fpsDund.rounded())
        }
    }
}
