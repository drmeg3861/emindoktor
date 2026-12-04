# emindoktor.com — proje notları (Claude için)

Sahibi: Dr. Öğr. Üyesi Muhammed Emin Göktepe — Trabzon Üniv. Tıp Fak. Aile Hekimliği AD.
Yanıt dili: Türkçe, kısa ve akıcı.

## Altyapı
| Parça | Nerede |
|---|---|
| Domain | emindoktor.com — METUnic'ten alındı (20.11.2026, yenileme 20.11.2027, ~₺1.020/yıl) |
| DNS | Cloudflare (drmeg38@gmail.com hesabı), nameserver: kevin / nadia.ns.cloudflare.com |
| Barındırma | Cloudflare Pages projesi `emindoktor` (ücretsiz), build yok, çıktı klasörü `/` |
| Kod | GitHub `drmeg3861/emindoktor` (public), `main` dalına push → ~10 sn'de yayında |
| Adresler | https://emindoktor.com · https://www.emindoktor.com · https://emindoktor.pages.dev |

Not: Chrome'daki GitHub hesabı `drmeg38` olabilir; Claude'un GitHub bağlantısı `drmeg3861` hesabında.
Cloudflare Pages GitHub uygulaması yalnızca bu depoya yetkili.
Öneri: kayıttan 60 gün sonra domain Cloudflare Registrar'a taşınabilir (yenileme ~10 $).

## Dosyalar
- `index.html` — ana sayfa (Klinik araçlar, Tıbbi hipnoz eğitimi, Sosyal medya)
- `ahurapor/index.html` — AHU Rapor uygulaması (tek dosya HTML + JS)
- `ahurapor/skrs.json` — ticari preparatlar, değişiklik listesi, Medula verisi
- `asi-takvimi/index.html` — Sağlık Bakanlığı Ulusal Çocukluk Dönemi Aşılama Takvimi (2026 kartı, 1 Eylül 2026 güncellemesi; v3 görünüm). Kaynak: dosyaism.saglik.gov.tr …/ek2026-ulusal-cocukluk-donemi-asilama-takvimipdf.pdf. Bakanlık kartı değişince tablo + "yaşa göre" listesi + öne çıkanlar elle güncellenir. Sayfadaki 4 adımlı "Kişisel aşı planı" (ön kontrol → geçmiş aşılar → özel aşılar → plan) GBP Genelgesi 2008/14 ve SPD 2026 sayfalarına dayanır; kurallar sayfadaki tek `<script>` içinde (build()). Yaşlar ikili yazılır ("3 ay 29 gün (121 gün)"). Rotavirüs: Rotarix (2 doz, 2.–4. ay; 1. doz ≤14 hf 6 gün, 2. doz ≤24 hf) ve RotaTeq (3 doz, 2.–4.–6. ay; 1. doz ≤12 hf, ≤32 hf) ayrı kartlar, yalnız biri seçilir; kartta "Bilimsel bilgi" ve "Uygulama önerisi" ayrı. Uygulama önerisi (kullanıcının pratiği): enjeksiyonlu iki canlı aşı (BCG, KKK, suçiçeği) aynı güne konmaz, 4 hafta ara; rota diğer canlı aşılarla aynı gün olabilir. 4 Ara 2026 denetimi: anne HBsAg sorusu (2 yaş altı; pozitif/bilinmiyor → uyarı, HBIG, HBsAg pozitifte ve <2000 g'da 1. ay tekli Hep-B — Bakanlık HSGM 19.03.2025 yazısı, 9–12. ay seroloji; kaynak Türk Neonatoloji Derneği 2026), suçiçeği II yakalama 49–72. ay (72 dahil), 72 ay üstü hekime; cinsiyet yalnız 10 yaş üstünde (gebelik sorusu için); RSV "Aşı dışı korunma · antikor" başlığında. Test seti: 18 vaka (31 Ocak, 29 Şubat, gelecek tarih, 48/49/72/73 ay). Hasta–hekim raporu (4 Ara): geçmiş dozlara isteğe bağlı tarih (S.dd, yakalama bu tarihlerden), planda "Özel aşılar dahil/çıkar", "Hekim için özet" (yapılanlar / eksik → yeni tarih / artık yapılmaz), "Hekime gönder" = Web Share + #r=<base64url JSON> bağlantısı (veri sunucuya gitmez; hekim ekranında yeniden hesaplanır, kayıt kutusu gizli), "Hekimler için formu yazdır" = QR + elle doldurma tablosu (QR yerel SVG, segno ile üretildi). Cihazda kayıt localStorage emd-asi-cocuklar-v1. Özel aşı günleri (4 Ara, kullanıcının pratiği): Rotarix, Bexsero, Nimenrix birlikte yapıldıysa sonraki dozlar da aynı güne toplanır (ozJoint: 6 hafta içindeki dozlar en geç olanın gününe, yalnız ileri kayar, Rotarix 24. hafta sınırı korunur). Seçenekler S.ozMode (değerler eski adla kalır): Bexsero+Nimenrix "A · Aynı gün (eş zamanlı)" = birlikte/iki (rota satırı: meningokoklarla aynı gün = birlikte, ayrı = iki) · "B · Ayrı günler (ardışık)" = ayri (aralarına 7 gün; meningokok dozları rutin aşı günlerine de 7 günden yakın konmaz; 4 Ara, kullanıcı isteği). Her model kartında Bilimsel bilgi / Uygulama önerisi + avantaj–dezavantaj; Bexsero KÜB "ayrı gün düşünülebilir" ifadesine dayanır. Rotarix/RotaTeq'ten biri Yapıldı ise diğer kartta yeşil tik "Rota aşısı yapıldı (… ile)". Özel aşı adlarında ticari ad yazılır (4 Ara, kullanıcı isteği): Meningokok ACWY (Nimenrix), Meningokok B (Bexsero), HPV (Gardasil 9), Grip (Vaxigrip, Influvac, Fluarix; 2026-27 sezonu İSTAHED listesi). İşaret anahtarları eski adla kalır (KN eşlemesi) ki kayıtlı çocuklar ve gönderilmiş bağlantılar bozulmasın. Geçmiş aşılar (4 Ara, kullanıcı isteği): her satır Yapıldı / Yapılmadı / Hatırlamıyorum; seçili düğmeye tekrar basınca seçim kalkar (S.done/S.adult: true/false/'u', boş = silinir). Hatırlanmayan doz yapılmamış sayılır (CDC/ACIP: yalnız yazılı, tarihli kayıt; grip ve PPSV23 hariç), plana mavi uyarı (e-Nabız/aşı kartı/aile hekimi kaydına bak; KKK, suçiçeği, Hep-A, Hep-B serolojisi). Erişkin sorularına KKK, suçiçeği, Hep-B eklendi: yapılmadı/hatırlamıyorum ya da risk grubu → hekim satırı (gebede canlı aşılar doğumdan sonra). Özel aşı "Plana ekle" aç/kapa: tekrar basınca S.oz[k]='bos'. Erişkin özel kartlar (4 Ara): HPV (Gardasil 9) 18–45 yaş, 26 yaşa kadar varsayılan plana ekli, 27–45 hekimle birlikte karar (varsayılan boş), gebede uyarı; Zona (Shingrix) ≥50 yaş ya da bağışıklığı baskılanmış ≥19 yaş, 2 doz (CDC/ACIP). Erişkin RSV (Arexvy, Abrysvo) tek doz: ≥75 varsayılan ekli, 50–74 kronik/bağışıklık baskılanmış hekimle karar; gebede gösterilmez (gebe RSV kartı ayrı). COVID-19 kartı ≥18 yaş, varsayılan boş, "hekime danışın" (CDC 2026–27, 23 Eyl 2026). ERİŞKİN BÖLÜMÜ LİTERATÜRE GÖRE (4 Ara, kullanıcı kararı: çocukta Bakanlık + SPD, erişkinde ACIP/CDC): kaynak CDC erişkin takvimi (2 Temmuz 2025 sürümü + Nisan 2026 RSV eki; mahkeme kararıyla sonraki ACIP oyları askıda) ve CDC 2026–27 COVID (23 Eyl 2026). Erişkin soruları adultQ(A): td3, td10, tdap, grip, (pnömokok gerekiyorsa) pcv20/pcv13/ppsv, kkk, vzv, hepb; eski 'pnk' anahtarı türü bilinmeyen pnömokok sayılır. Td: seri eksikse 3 doz (biri Tdab), tamamsa 10 yılda bir, erişkinlikte 1 Tdab, her gebelikte Tdab 27–36. hf. Pnömokok ≥50 ya da 19–49 risk (kro, sig, imm/ste): PCV20/21 tek doz ya da PCV15 + PPSV23 (1 yıl; imm 8 hf). Hep-B 19–59 rutin 3 doz, ≥60 risk/istek (hekim). KKK 1957 sonrası doğan, kayıt yoksa 1 doz (sağlık çalışanı 2); suçiçeği 1980 sonrası ya da sağlık çalışanı, 2 doz; gebe/imm'de canlı aşılar not olarak. Grip her erişkin (≥65 yüksek doz/adjuvanlı tercih), COVID her erişkin (def ekle), zona ≥50 / ≥19 imm, RSV ≥75 ya da 50–74 risk (def ekle), HPV ≤26 ekli / 27–45 boş (<15'te başlayan seri 2 doz), Hep-A kartı (risk/istek). Gebelik haftası alanı (S.gw; bağlantıda g0 = tahmini 0. hafta tarihi) Tdab ve Abrysvo (32–36 hf, Eyl–Oca) gününü hesaplar. Yeni adult durumlar: sig (sigara/alkol), sag (sağlık çalışanı), min 216 ay. Kart alanı rt:true → planda 'Önerilen' (takvim türü); erişkin etiketleri TGA. 6. denetim (4 Ara): 2 yaş altına doğum ağırlığı (S.bw, bağlantıda bw) ve doğum haftası (S.bga, bga) alanları; <2000 g'da Hep-B doğum dozu seriye sayılmaz (CDC), HBsAg bilinmiyor + <2000 g → doğumda HBIG + 1. ay tekli doz, HBsAg negatif + <2000 g → doğum dozu Bakanlık gereği kalır, erteleme notu (TND 2026); BCG <34 hf: max(2 ay, düzeltilmiş 34 hf), <2000 g ise 'en erken' + hekim (TND 2026); son 6 aydaki tarihsiz KKK/suçiçeği dozları için uyarı. Erişkin: 'asp' durumu (dalak yokluğu → MenACWY 2 doz 8 hf, MenB 2 doz 1 ay, Hib 1 doz, pnömokok 8 hf aralık), pcv15 sorusu ayrı (PCV15 → PPSV23; PCV13 → PCV20/21 1 yıl; PCV13+PPSV23 → 5 yıl, ≥65 hekim; PPSV23 → PCV15/20/21), canlı aşı yasağı yalnız ağır bağışıklık baskılanmasında, grip ≥65 rekombinant da.
- `tools/` — SKRS/enteral veri üretim betikleri (Python)

## AHU Rapor — kurallar
- Kaynak: Uzm. Dr. Ensar Erdoğan, "Aile Hekimliği Uzmanlarının Rapor Çıkarabildiği İlaçlar" (rev. 17.03.2026, TAHUD). Açılış ekranında kaynak + geliştirici künyesi korunur.
- Arama: etken madde / ticari ad / tanı; harf harf daralır, tek sonuçta kart açılır, Enter tüm yazıyı seçer.
- Ticari adlar yalnızca resmi listeden (SKRS e-reçete listesi, TİTCK ruhsat listesi); A→Z sıralı, "ticari kaygı yok". Marka uydurma.
- Statin sınırları (AH uzmanı): Atorva ≤20, Rosuva ≤10, Pitava ≤4, Prava ≤20 mg.
- Medula doğrulaması: kullanıcı kendisi giriş yapar; şifre girilmez. Yalnız İlaç Bilgisi / İlaç Listeleri ekranları; hasta ekranları (KVKK) açılmaz. Yavaş ve parça parça sorgula.
- Medula farkları: Misoprostol yalnız Kadın Doğum; salbutamol / salbutamol+ipratropium / flutikazon NEBÜL formları AH ✕ (inhaler ✓).
- Tıbbi malzeme: strip, glukometre, iğne ucu (raporsuz), hasta bezi (yalnız 2./3. basamak), ostomi; sonda/yara/ortez AH ✕. Marka listeleri resmi değil, örnektir.
- Sağlık kurulu: yetişkin enteral beslenme (SUT 4.2.8.A) branş şartı yok → 3 AH uzmanı kurulu ✓ (malnütrisyon: 3 ay, ≤1200 kcal; kanser/tüple beslenen: 6 ay). Kıvam artırıcı, hepatik formül, çocuk enteral AH ✕.
- Mümessil formu: Google Form (Drive'da "AHU Rapor – Form Betiği"); gelen öneriler doğrudan uygulamaya yazılmaz, önce Medula'da doğrulanır.

## Tema (28.11.2026, v3 "Varsity düzeni" — kullanıcı isteği, varsity.vc örnek alındı)
- Ana sayfa bölümleri: üst bar (tarih/saat · logo · yeşil "Ben kimim?") → fotoğraf ızgaralı giriş (3×2 hücre, kaydırınca renk) → kaydırmayla toplanan ilgi alanı etiketleri + "Sağlığa geniş bir perspektiften bakmak" → görev yeri şeridi → Ben kimim metni + sayılar → yığılan alan kartları → filtreli araç/eğitim listesi (üzerine gelince yeşil + imleç etiketi) → sosyal ızgara → yayın kolajı → sarı abone bandı → büyük "emindoktor" yazılı alt bilgi.
- Palet aynı: beyaz, sarı `#f9ba27`, yeşil `#7abe4a`, açık mavi `#d6f1fb`, turkuaz `#14b8b0`; metin `#0d1b2a`. Varsity'nin markası/görselleri/metni kullanılmaz.
- Yazı: Marcellus (başlık, büyük harf) + Hanken Grotesk (metin/etiket). Türkçe büyük harfte (İ, Ğ, Ç) satır aralığı ≥1.0 tut.
- Giriş fotoğrafı: `img/hero.webp` (1500 px) + `img/hero-780.webp` — kaynak `/mnt/project-files/emindoktor/ben-kimim/fotograf.webp`.
- Ana sayfada yollar göreli (`img/...`, `ahurapor/`); `?onizleme` parametresi Ben kimim penceresinin kendiliğinden açılmasını kapatır (ekran görüntüsü için).
- Alt sayfalar (AHU Rapor, döküntülü rehber) henüz v2 görünümünde. Döküntülü rehberde hastalık başına renkler içerik kodudur, korunur.
- Logo: `img/logo-kalp.webp`; favicon `favicon.ico`, `favicon-32.png`, `apple-touch-icon.png`.

## Güncelleme akışı
1. Yeni SKRS e-reçete listesi (xlsx) gelince `tools/build.py` ile `ahurapor/skrs.json` yeniden üret.
   - Girdiler (`rows.json`, `names.json`, `etkin.json`) varsayılan olarak `tools/in/` klasöründe aranır; başka klasör için `--girdi YOL`.
   - `python3 tools/build.py` → `tp.json` + `bar.json`; `python3 tools/ent_build.py` → `ent.json` (aynı klasöre yazılır).
   - Yollar betiğin konumuna göre çözülür, hangi klasörden çalıştırıldığı fark etmez.
2. `index.html` / `skrs.json` değiştir → commit → `git push origin main`.
3. https://emindoktor.com/ahurapor/ açıp kontrol et.

## Bekleyenler
- Sosyal medya (23.11.2026): YouTube @emindoktorcom, Instagram @emindoktorcom, Linktree linktr.ee/emindoktor — ana sayfa kartları + JSON-LD sameAs. Hipnoz video ve podcast listeleri sitede, YouTube bağlantılarıyla (20.11.2026 doğrulandı; YouTube Music değil).
- Mümessil formu linki hazır olunca QR + uygulama içi "Eksik preparat mı var?" bağlantısı.
- APK sürümü (aynı dosyalardan).
