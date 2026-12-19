# Live Class va Student Results

Firebase Authentication ichidan haqiqiy Teacher akkauntining UID qiymatini oling. Quyidagi TEACHER_UID o‘rniga shu qiymatni yozing. users kolleksiyasida shu akkauntning role maydoni teacher bo‘lishi kerak. Faqat Admin paroli bilan kirish bu ruxsatni bermaydi.

Quyidagi bo‘lakni mavjud Firestore Rules ichidagi match /databases/{database}/documents blokiga birlashtiring. Boshqa kolleksiyalar uchun qoidalarni saqlang. Oldingi keng ruxsatlar va ushbu kolleksiyalarga tegishli eski qoidalarni tekshiring. Umumiy allow read, write qoidasi bo‘lsa, quyidagi cheklovlar yetarli bo‘lmaydi.

```
function classTeacher() {
  return request.auth != null && request.auth.uid == 'TEACHER_UID';
}
match /liveClasses/{room} {
  allow read: if request.auth != null;
  allow create, update: if classTeacher() && request.resource.data.host == request.auth.uid;
  allow delete: if classTeacher();
  match /viewers/{connection} {
    allow create: if request.auth != null && request.resource.data.uid == request.auth.uid
      && request.resource.data.keys().hasOnly(['uid','offer'])
      && request.resource.data.offer is string
      && get(/databases/$(database)/documents/liveClasses/$(room)).data.pulse > request.time - duration.value(90,'s');
    allow read, delete: if classTeacher() || (request.auth != null && resource.data.uid == request.auth.uid);
    allow update: if classTeacher() && request.resource.data.diff(resource.data).affectedKeys().hasOnly(['answer']);
  }
}
match /{kind}/{result} {
  allow read: if kind in ['reading_results','listening_results'] && request.auth != null
    && (classTeacher() || resource.data.userId == request.auth.uid);
  allow create: if kind in ['reading_results','listening_results'] && request.auth != null
    && request.resource.data.userId == request.auth.uid && result == request.auth.uid + '_' + request.resource.data.testId;
  allow update: if kind in ['reading_results','listening_results'] && request.auth != null
    && resource.data.userId == request.auth.uid && request.resource.data.userId == request.auth.uid
    && request.resource.data.testId == resource.data.testId;
}
```

HTTPS saytida Teacher → Live Class → Ekranni ulashish orqali kerakli oynani tanlang. Audio uchun brauzer taklif qilsa tab ovozini ham ulashing. O‘quvchi Live Class → Darsga kirish tugmasini bosadi va video ovozini yoqishi mumkin. Dars barcha tizimga kirgan foydalanuvchilarga ochiq. Dars tugagach To‘xtatish tugmasini bosing. Sahifa kutilmaganda yopilsa dars taxminan 90 soniyada ro‘yxatdan tushadi. Uzilib qolgan ulanish hujjatlari bazada qolishi mumkin.

Har bir o‘quvchiga alohida WebRTC oqimi uzatiladi. Katta sinflar uchun server orqali tarqatish, ayrim tarmoqlar uchun TURN kerak bo‘ladi. STUN serveri ulanishni topishga yordam beradi.

Student Results → Listening yoki Reading → o‘quvchi natijasi. Har bir testning oxirgi urinishi ko‘rinadi. HTML test ISCO_RESULT xabarida score va answers yuborishi yoki ilovadagi score-summary va result-details jadvaliga mos bo‘lishi kerak. Faqat ball yuborilsa javoblar ko‘rinmaydi. Faqat ishonchli HTML testlarni yuklang.

## Darslar arxivi

Firebase Storage xizmatini yoqing. src/firebase.js ichidagi storageBucket loyihadagi haqiqiy bucket bilan mos bo‘lsin. Saqlash va trafik xarajatlarini nazorat qiling. Quyidagi Firestore bo‘lagini yuqoridagi classTeacher funksiyasi bilan bir joyga qo‘shing.

```
match /lessonArchive/{lesson} {
  allow read: if request.auth != null;
  allow write: if classTeacher();
}
```

Storage Rules ichidagi match /b/{bucket}/o blokiga quyidagini qo‘shing. TEACHER_UID o‘rniga xuddi shu o‘qituvchining Firebase Authentication UID qiymatini yozing. Boshqa umumiy qoidalar yozishga ruxsat bermasligini tekshiring.

```
match /lessons/{lesson} {
  allow get: if request.auth != null;
  allow create, update: if request.auth != null && request.auth.uid == 'TEACHER_UID'
    && request.resource.contentType.matches('video/(webm|mp4)');
}
```

Storage bucket CORS sozlamalarida saytning to‘liq HTTPS manzili uchun GET ga ruxsat bering. archive-cors.json ichidagi namunaviy domenni almashtiring. Mavjud CORS sozlamalariga qo‘shing.

Live Class bo‘limida dars nomini kiriting. Yozib olish dastlab yoqilgan. Faqat ekran va brauzer orqali ulashilgan audio yoziladi. Mikrofon yozilmaydi. Dars qatnashchilariga yozuv haqida oldindan ayting. O‘quvchilar kamerasi va mikrofoni so‘ralmaydi.

Darsni To‘xtatish bilan yakunlang. Arxivga saqlandi xabarini kuting. Xato chiqsa Qayta yuklash yoki Nusxa olish tugmasini ishlating. Yozuv tugagunga qadar brauzer xotirasida turadi. Sahifa yangilansa yoki yopilsa saqlanmagan yozuv yo‘qolishi mumkin. Uzun darslarni qismlarga ajratish mumkin. Video qayta ko‘rishdan avval to‘liq yuklanadi. Avval qisqa dars bilan Teacher va Student akkauntlarida sinang.

## Dars materiallari va Writing feedback

Yangi jszip kutubxonasi package.json ga qo‘shildi. Yangi versiyani npm install va npm run build orqali yig‘ing yoki Netlify orqali qayta build qiling.

Firestore bazasida writing_entries uchun oldingi ruxsatlarni tekshiring. O‘quvchi feedback yozishi yoki boshqalarning javobini ko‘rishi mumkin bo‘lgan keng qoidalarni olib tashlang. Yuqoridagi classTeacher() bilan ishlaydigan qoidalar quyida.

```
match /writing_entries/{entry} {
  allow read: if classTeacher() || (request.auth != null && resource.data.userId == request.auth.uid);
  allow create: if request.auth != null && request.resource.data.userId == request.auth.uid
    && entry == request.auth.uid + '_' + request.resource.data.testId
    && !request.resource.data.keys().hasAny(['feedback1','feedback2','feedbackAt']);
  allow update: if classTeacher() && request.resource.data.diff(resource.data).affectedKeys().hasOnly(['feedback1','feedback2','feedbackAt']);
  allow delete: if classTeacher();
}
```

Storage Rules ichidagi /b/{bucket}/o blokiga qo‘shing. TEACHER_UID qiymatlarini almashtiring.

```
match /lessons/{lesson} {
  allow delete: if request.auth != null && request.auth.uid == 'TEACHER_UID';
}
match /materials/{lesson}/{file} {
  allow get: if request.auth != null;
  allow create: if request.auth != null && request.auth.uid == 'TEACHER_UID'
    && request.resource.size <= 25 * 1024 * 1024;
  allow delete: if request.auth != null && request.auth.uid == 'TEACHER_UID';
}
```

Live Class → Darslar arxivi → Batafsil orqali izoh va fayllar qo‘shiladi. Ularni tizimga kirgan barcha foydalanuvchilar ko‘radi. Fayllar alohida yuklanadi. Darsni o‘chirish tasdiqlanganda materiallar, video va arxiv yozuvi ketma-ket o‘chadi. Aloqa uzilsa qisman o‘chishi mumkin. Bunday holda amalni takrorlang.

Teacher → Students Writings → Word ikkala javob va saqlangan fikrlarni bitta DOCX faylga chiqaradi. O‘qish va feedback orqali ikki Task uchun alohida izoh yozib saqlang. O‘quvchi Writing → Ustoz fikri orqali o‘qiydi.
