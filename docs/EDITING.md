# Editing uncvl.xyz · uncvl.xyz'yi düzenlemek

## EN

### The easy way: the web editor
1. Open **https://uncvl.xyz/admin/** and choose **Sign in with GitHub**. You need write access to `uncvl/uncvl.xyz`.
2. Pick **Events**, **Releases**, **People** or **Posts**, then **New**. Fill in the form and upload the poster or cover.
3. **Save**. Your change becomes a draft (a pull request). When it's ready, set it to **Ready** and **Publish**.
4. About a minute later the site is rebuilt and live. Events move from *upcoming* to *past* automatically after their date.

### Without the web editor (GitHub website)
1. Copy `templates/event/index.md` into a new folder `src/events/YYYY-MM-DD-short-name/` (on GitHub: *Add file → Create new file*, type the path).
2. Upload the poster into the same folder (*Add file → Upload file*).
3. Fill in the fields. Comments after `#` explain each one. Commit to a new branch and open a pull request.

### Tips
- Write each language in its own field (`text_en`, `text_tr`). If one is empty, the page shows the other language with a "needs translation" note.
- `*word*` highlights a word, and a blank line starts a new paragraph.
- Upload the **largest** version of an image. The site makes the small versions itself.
- Images and videos you upload in the editor go straight to our media storage (Cloudflare R2). There is no key to enter: your GitHub login is checked. They are shrunk to WebP automatically.
- `codename` is the computer-science name of the night (e.g. *break protocol*, *zero day exploit*).

### Event fields
- **Event type**: Bass, Breaks, Punk, Synth, Art. Pick one or more; the event shows under each of them on the events page.
- **Event content**: what the event offers (Music, Performance Art, Exhibition, Art Market, Swap Market, Workshop, Forum…). Pick one or more.
- **Event flavor**: free text, shown above the title, e.g. *bass ⤬ breaks ⤬ core* or *bass breaks core + punk*.
- **Music genres**: type a few letters and pick one or more genres. Each one links to its page on the Sound page.
- **Credit**: shown under the poster, e.g. *Artwork: …, Poster design: …*.
- **Lineup**: for each artist, **Duration** (e.g. *75 min*), **Act type** (DJ Set, Live Set, Concert, Visuals, Lecture…; one or more) and an optional note. They show in the artist's box. Start times go in the **Schedule**.
- **Promo video**: upload the promo mp4, or choose *Enter URL* and paste its link on our PeerTube channel (https://v.basspistol.org/c/uncivilization_channel/videos). **After videos**: PeerTube links of videos from the night. YouTube is no longer used.
- **Exhibition** and **Art market**: one artist name per line; each list gets its own heading on the page.
- **Notes**: anything extra, shown at the very end of the event page.
- **Resident Advisor link**: the event's page on ra.co (e.g. https://ra.co/events/2424917), shown as "ra" next to the date and venue. For an artist, add their RA page under **Links** with the name *Resident Advisor*.
- **Visibility** (events, releases, people, posts): *Unlisted* keeps the page working for anyone who has its link, but leaves it out of every list on the site, the feed, the sitemap and search engines. Good for a private event. *Draft* is different: it hides the page completely.
- **Genres** (Sound → Genres): *Visibility* decides whether a genre is listed on the Sound page, under its supergenres and gets its own page. *Hidden* keeps it in the CMS only; events still show its name as plain text.
- **Sound recordings**: a SoundCloud playlist or track recorded at the event. Shown under SOUND RECORDINGS.

### Lists
**Site texts → Lists / Listeler** holds the choices for Event content and Act type. Add a new one there and it becomes available in every event.

### Sound (genres)
- **Sound: Genres** has one entry per music genre: name, supergenres, description (EN/TR) and "see also" links. Each genre gets a page under /sound/genres/ that lists the events, artists and releases tagged with it. A new genre added here can be picked on events, artists and releases right away.
- **Sound: Supergenres** holds the umbrella terms (Bass, Break, Core…), with a letter code and a definition. They aren't picked on events: a supergenre page lists the events and releases that have one of its genres, and the people tagged with it.
- **People** and **Releases** have a **Music genres** field too.
- **Site texts → Sound page** has the texts of /sound/: the intro at the top and the Genre types text at the bottom.
- Renaming a genre: events keep the old name, so change it there too (the site check lists any genre name that doesn't exist).

### Organization and work units
- **Site texts → Organization page** is the text of /organization/.
- **Work units / Çalışma birimleri** holds the groups people can join, shown as cards under that text. Each one has a type (PROJECT, WORK, ORG), a department (ACTION, RESEARCH, PRODUCTION, TECH), a joining status (open to join, open to applications, not looking for people right now), who can join, and a short list of what the group is doing. Change the status when it changes; *Position in the list* sets the order.

### Concept
- **Site texts → Concept page** is /concept/: an intro and a list of **blocks**, each with a heading, a short text and an optional link (e.g. `/sound/`). Add a block for a new theme, drag blocks to reorder.
- **Site texts → World Building Project page** is /concept/world-building/. Use `##` for main sections and `###` for sub-sections. The jump links at the top point to the four `##` headings; if you rename one, ask for the links to be updated.
- Both are in English for now; when a Turkish field is empty, the English text is shown with a small "needs translation" note.

### Releases
- **Links**: one field per platform; the page shows them in that order. **Database Links** (MusicBrainz, Discogs, RateYourMusic…) are shown as "listed on".
- **Mirlo player id**: makes the player under LISTEN. In Mirlo's embed code it is the number after `trackGroup/` (e.g. *2886*); pasting the whole code works too.
- **Credits (EN)** and **Künye (TR)**: if one is empty, the other is shown in both languages.

### People
- **Supergenres**: the person is listed on the page of each supergenre picked here.
- **Fields of practice**, **Roles in Uncivilization Events** and **Roles in Uncivilization Productions** are shown on the person's page.
- **Involvement in Uncivilization** is for the team and isn't shown on the site. The repository is public though, so it can be read there.

### Links (footer and /links/ pages)
**Site texts → Links** holds our music platforms, fediverse accounts, Nostr key and chat room. The footer and the pages under /links/ use the same list and order. An entry without a link isn't shown; add the link and it appears.

## TR

### Kolay yol: web editörü
1. **https://uncvl.xyz/admin/** adresine git ve **Sign in with GitHub** ile giriş yap. `uncvl/uncvl.xyz` deposunda yazma yetkin olmalı.
2. **Events / Releases / People / Posts** → **New**. Formu doldur, afişi/kapağı yükle.
3. **Save** → değişiklik taslak olur (pull request). Hazır olunca **Ready** → **Publish**.
4. Yaklaşık bir dakika sonra site yeniden oluşturulur. Etkinlikler tarihleri geçince otomatik olarak *geçmiş* listesine taşınır.

### Web editörü olmadan (GitHub sitesi)
1. `templates/event/index.md` dosyasını `src/events/YYYY-AA-GG-kisa-ad/` klasörüne kopyala.
2. Afişi aynı klasöre yükle.
3. Alanları doldur (`#` sonrasındaki açıklamalar yardımcı olur), yeni bir dala commit'le ve pull request aç.

### İpuçları
- Her dili kendi alanına yaz (`text_en`, `text_tr`). Biri boşsa sayfa diğerini "çeviri gerekiyor" notuyla gösterir.
- `*kelime*` vurgular, boş satır yeni paragraf başlatır.
- Görselin **en büyük** halini yükle. Küçük boyutları site kendisi üretir.
- Editörden yüklediğin görseller ve videolar doğrudan medya depomuza (Cloudflare R2) gider. Anahtar girmen gerekmez, GitHub girişin kontrol edilir. Görseller otomatik olarak WebP'ye küçültülür.

### Etkinlik alanları
- **Event type / Etkinlik türü**: Bass, Breaks, Punk, Synth, Art. Bir ya da daha fazlasını seç; etkinlik, etkinlikler sayfasında her birinin altında görünür.
- **Event content / Etkinlik içeriği**: etkinlikte neler var (Müzik, Performans Sanatı, Sergi, Sanat Pazarı, Takas Pazarı, Atölye, Forum…). Bir ya da daha fazlasını seç.
- **Event flavor**: serbest metin, başlığın üstünde görünür, örn. *bass ⤬ breaks ⤬ core* ya da *bass breaks core + punk*.
- **Music genres / Müzik türleri**: birkaç harf yaz ve bir ya da daha fazla tür seç. Her tür, Ses sayfasındaki kendi sayfasına bağlanır.
- **Credit / Emeği geçenler**: afişin altında görünür, örn. *Artwork: …, Poster design: …*.
- **Lineup / Kadro**: her sanatçı için **Duration / Süre** (örn. *75 min*), **Act type / Performans türü** (DJ Set, Live Set, Concert, Visuals, Lecture…; bir ya da daha fazla) ve isteğe bağlı not. Sanatçı kutusunda görünür. Başlangıç saatleri **Schedule / Akış** kısmına yazılır.
- **Promo video**: tanıtım videosunun mp4 dosyasını yükle ya da *Enter URL* seçip PeerTube kanalımızdaki linkini yapıştır (https://v.basspistol.org/c/uncivilization_channel/videos). **After videos**: geceden videoların PeerTube linkleri. YouTube artık kullanılmıyor.
- **Exhibition** ve **Art market**: her satıra bir sanatçı adı; iki liste sayfada ayrı başlıklarla görünür.
- **Notes**: ek bilgi, etkinlik sayfasının en sonunda görünür.
- **Resident Advisor link**: etkinliğin ra.co sayfası (örn. https://ra.co/events/2424917), tarih ve mekanın yanında "ra" olarak görünür. Bir sanatçı için RA sayfasını **Links** altına *Resident Advisor* adıyla ekle.
- **Visibility** (etkinlik, yayın, kişi, yazı): *Unlisted* sayfayı linki olan herkese açık tutar, ama sitedeki hiçbir listede, feed’de, site haritasında ve arama motorlarında göstermez. Özel bir etkinlik için uygun. *Draft* farklıdır: sayfayı tamamen gizler.
- **Genres** (Sound → Genres): *Visibility*, türün Sound sayfasında, üst türlerinin altında listelenip kendi sayfası olup olmayacağını belirler. *Hidden* türü sadece CMS’te tutar; etkinliklerde adı düz metin olarak görünür.
- **Sound recordings / Ses kayıtları**: etkinlikte kaydedilen SoundCloud listesi veya parçası. SES KAYITLARI başlığı altında görünür.

### Listeler
**Site texts → Lists / Listeler**, Event content ve Act type seçeneklerini tutar. Oraya yeni bir seçenek eklersen tüm etkinliklerde seçilebilir olur.

### Ses (türler)
- **Sound: Genres / Ses: Türler** her müzik türü için bir kayıt tutar: ad, üst türler, açıklama (EN/TR) ve "ayrıca bak" linkleri. Her türün /sound/genres/ altında, o türle etiketlenmiş etkinlikleri, sanatçıları ve yayınları listeleyen bir sayfası olur. Buraya eklenen yeni bir tür etkinliklerde, sanatçılarda ve yayınlarda hemen seçilebilir.
- **Sound: Supergenres / Ses: Üst türler** çatı terimleri (Bass, Break, Core…) harf kodu ve tanımıyla tutar. Etkinliklerde seçilmezler: bir üst türün sayfası, onun türlerinden birine sahip etkinlikleri ve yayınları, bir de o üst türle etiketlenmiş kişileri listeler.
- **People** ve **Releases** kayıtlarında da **Music genres** alanı var.
- **Site texts → Sound page** /sound/ sayfasının metinlerini tutar: üstteki giriş ve en alttaki Tür tipleri metni.
- Bir türün adını değiştirirsen etkinliklerde eski ad kalır, oralarda da değiştir (site kontrolü olmayan tür adlarını listeler).

### Organizasyon ve çalışma birimleri
- **Site texts → Organization page** /organization/ sayfasının metnidir.
- **Work units / Çalışma birimleri** katılınabilecek grupları tutar; metnin altında kartlar olarak görünür. Her birinin türü (PROJECT, WORK, ORG), bölümü (ACTION, RESEARCH, PRODUCTION, TECH), katılım durumu (katılıma açık, başvurulara açık, şu an katılıma ihtiyaç yok), kimlerin katılabileceği ve grubun ne yaptığına dair kısa bir listesi olur. Durum değişince güncelle; *Position in the list* sırayı belirler.

### Konsept
- **Site texts → Concept page** /concept/ sayfasıdır: bir giriş ve **bloklar** listesi; her blokta başlık, kısa bir metin ve isteğe bağlı bir link (örn. `/sound/`) olur. Yeni bir tema için blok ekle, sıralamak için sürükle.
- **Site texts → World Building Project page** /concept/world-building/ sayfasıdır. Ana bölümler için `##`, alt bölümler için `###` kullan. Üstteki atlama linkleri dört `##` başlığına gider; birinin adını değiştirirsen linklerin güncellenmesini iste.
- İkisi de şimdilik İngilizce; Türkçe alan boşsa İngilizce metin küçük bir "çeviri gerekiyor" notuyla gösterilir.

### Yayınlar
- **Links**: her platform için bir alan; sayfada bu sırayla görünür. **Database Links** (MusicBrainz, Discogs, RateYourMusic…) "listelendiği yerler" olarak görünür.
- **Mirlo player id**: DİNLE altındaki oynatıcıyı oluşturur. Mirlo'nun embed kodunda `trackGroup/` sonrasındaki sayıdır (örn. *2886*); kodun tamamını yapıştırmak da olur.
- **Credits (EN)** ve **Künye (TR)**: biri boşsa diğeri iki dilde de gösterilir.

### Kişiler
- **Supergenres / Üst türler**: kişi, burada seçilen her üst türün sayfasında listelenir.
- **Fields of practice**, **Roles in Uncivilization Events** ve **Roles in Uncivilization Productions** kişinin sayfasında görünür.
- **Involvement in Uncivilization** ekip içindir, sitede gösterilmez. Ama depo herkese açık olduğu için orada okunabilir.

### Bağlantılar (footer ve /links/ sayfaları)
**Site texts → Links** müzik platformlarımızı, fediverse hesaplarımızı, Nostr anahtarımızı ve sohbet odamızı tutar. Footer ve /links/ altındaki sayfalar aynı listeyi ve sırayı kullanır. Linki olmayan kayıt görünmez; link eklenince ortaya çıkar.
