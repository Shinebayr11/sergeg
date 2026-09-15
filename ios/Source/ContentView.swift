import SwiftUI

struct ContentView: View {
    @StateObject private var merdegch = NuurMerdegch()

    var body: some View {
        NavigationStack {
            Group {
                if merdegch.demjihgui {
                    ContentUnavailableView(
                        "Төхөөрөмж дэмжихгүй",
                        systemImage: "faceid",
                        description: Text("Нүүр мөрдөлт нь Face ID-тай төхөөрөмж шаардана.")
                    )
                } else {
                    jagsaalt
                }
            }
            .navigationTitle("Сэргэг — IR туршилт")
            .navigationBarTitleDisplayMode(.inline)
            .toolbar {
                Button(merdegch.ajillaj ? "Зогсоох" : "Эхлүүлэх") {
                    merdegch.ajillaj ? merdegch.zogsooh() : merdegch.ehluuleh()
                }
            }
        }
    }

    private var jagsaalt: some View {
        List {
            Section("Гол үзүүлэлт") {
                Mur("Нүүр мөрдөгдөж байна",
                    merdegch.nuurOlson ? "тийм" : "үгүй",
                    ongo: merdegch.nuurOlson ? .green : .red)
                Mur("Мөрдөлтийн хувь", "\(merdegch.ilreltHuv)%",
                    ongo: merdegch.ilreltHuv >= 90 ? .green
                        : merdegch.ilreltHuv < 50 ? .red : .primary)
                Mur("Зай", String(format: "%.0f см", merdegch.zai * 100),
                    tail: "TrueDepth 15–100 см")
                Mur("Гэрэлтүүлэг", String(format: "%.0f лм", merdegch.gerel),
                    tail: merdegch.gerel < 50 ? "бараг харанхуй" : "гэрэлтэй")
            }

            Section("Нүүрний хувирал") {
                Mur("Зүүн нүд анилт", String(format: "%.2f", merdegch.zuunNud))
                Mur("Баруун нүд анилт", String(format: "%.2f", merdegch.baruunNud))
                Mur("Нүд жийлийлт", String(format: "%.2f", merdegch.zuunJiiles))
                Mur("Ам нээлт", String(format: "%.2f", merdegch.amNeelt))
            }

            Section("Гүйцэтгэл") {
                Mur("Хурд", "\(merdegch.fps) фр/сек")
            }

            Section {
                Text("""
                Туршилт: утсаа хөндлөвчний өндөрт, жолоочийн нүүрнээс \
                60–80 см зайд тавь. Дараа нь гэрлээ бүрэн унтраа.

                Хэрэв харанхуйд «Мөрдөлтийн хувь» 90%-аас дээш хэвээр \
                байвал TrueDepth-ийн IR ажиллаж байна гэсэн үг.

                Нарны шилтэйгээ бас шалга — IR шилээр нэвтэрдэг.
                """)
                .font(.footnote)
                .foregroundStyle(.secondary)
            }
        }
    }
}

/// Нэр–утга хос мөр.
private struct Mur: View {
    let ner: String
    let utga: String
    var tail: String? = nil
    var ongo: Color = .primary

    init(_ ner: String, _ utga: String, tail: String? = nil, ongo: Color = .primary) {
        self.ner = ner
        self.utga = utga
        self.tail = tail
        self.ongo = ongo
    }

    var body: some View {
        HStack {
            VStack(alignment: .leading, spacing: 2) {
                Text(ner)
                if let tail {
                    Text(tail).font(.caption2).foregroundStyle(.tertiary)
                }
            }
            Spacer()
            Text(utga)
                .monospacedDigit()
                .foregroundStyle(ongo)
        }
    }
}

#Preview {
    ContentView()
}
