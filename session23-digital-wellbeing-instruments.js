/* Sesi 23 — Psikologi Kesejahteraan Digital.
 * KSD-24 adalah formulir eksploratif orisinal untuk refleksi dan konseling.
 * Tidak menyalin butir, norma, atau skoring instrumen pihak ketiga.
 * Belum tervalidasi psikometrik; tanpa norma/cut-off; bukan alat diagnosis.
 */
(function registerSession23(){
"use strict";
if(typeof INSTRUMENTS==="undefined") throw new Error("Bank instrumen utama harus dimuat sebelum Sesi 23.");
if(typeof window==="undefined" || !window.InstrumentScoring) throw new Error("Mesin validasi skoring harus dimuat sebelum Sesi 23.");
if(Object.prototype.hasOwnProperty.call(INSTRUMENTS,"KSD-24")) throw new Error("ID instrumen KSD-24 sudah digunakan.");
var scale=[
 {value:0,label:"Tidak pernah"},
 {value:1,label:"Jarang"},
 {value:2,label:"Kadang-kadang"},
 {value:3,label:"Sering"},
 {value:4,label:"Hampir setiap hari"}
];
var instruction="Kuesioner eksploratif ini ditujukan bagi orang dewasa berusia 18 tahun ke atas. Pikirkan pengalaman Anda selama 30 hari terakhir terkait penggunaan ponsel, komputer, internet, media sosial, gim, dan teknologi digital lainnya. Jawablah berdasarkan pengalaman pribadi, bukan berdasarkan lama waktu layar semata. Pilih seberapa sering setiap pernyataan menggambarkan pengalaman Anda. Tidak ada jawaban benar atau salah. Anda boleh melewati pertanyaan yang terasa tidak nyaman dan membahasnya bersama konselor. Formulir ini merupakan instrumen eksploratif orisinal, belum tervalidasi secara psikometrik, tidak memiliki norma atau cut-off, dan bukan alat diagnosis. Penggunaan teknologi dapat dipengaruhi kebutuhan pekerjaan, pendidikan, aksesibilitas, kondisi sosial, dan budaya.";
var dimensions=[
 {name:"Pola Penggunaan dan Kesadaran Digital",itemNumbers:[1,2,3,4,5,6]},
 {name:"Distraksi Digital dan Pengelolaan Perhatian",itemNumbers:[7,8,9,10,11,12]},
 {name:"Regulasi Emosi dan Tekanan Sosial Digital",itemNumbers:[13,14,15,16,17,18]},
 {name:"Batas Digital, Pemulihan, dan Keseimbangan Aktivitas",itemNumbers:[19,20,21,22,23,24]}
];
var items=[
 "Saya menggunakan perangkat digital lebih lama daripada yang sebelumnya saya rencanakan.",
 "Saya membuka aplikasi atau situs digital tanpa tujuan yang jelas.",
 "Saya sulit menyadari berapa banyak waktu yang telah saya habiskan di perangkat digital.",
 "Saya menggunakan perangkat digital sebagai kegiatan otomatis ketika memiliki waktu luang.",
 "Saya kesulitan mengenali situasi yang membuat saya meningkatkan penggunaan perangkat digital.",
 "Saya merasa pola penggunaan digital saya tidak selalu sesuai dengan kebutuhan atau prioritas saya.",
 "Notifikasi atau pesan digital mengganggu konsentrasi saya saat melakukan kegiatan penting.",
 "Saya beralih ke aplikasi atau konten lain ketika sedang berusaha menyelesaikan suatu tugas.",
 "Saya memeriksa perangkat digital meskipun tidak ada kebutuhan mendesak.",
 "Saya kesulitan kembali fokus setelah terdistraksi oleh aktivitas digital.",
 "Saya merasa perlu segera merespons pesan meskipun sedang melakukan kegiatan lain.",
 "Penggunaan perangkat digital mengganggu waktu belajar, bekerja, atau percakapan langsung saya.",
 "Saya menggunakan aktivitas digital untuk menghindari perasaan tidak nyaman yang sedang saya alami.",
 "Saya merasa gelisah ketika tidak dapat mengakses perangkat atau layanan digital yang biasa saya gunakan.",
 "Saya membandingkan kehidupan atau pencapaian diri dengan unggahan orang lain di ruang digital.",
 "Interaksi atau komentar di ruang digital memengaruhi suasana hati saya secara berulang.",
 "Saya merasa tertekan untuk selalu aktif, terlihat, atau merespons di ruang digital.",
 "Saya tetap memikirkan konflik atau pengalaman negatif di internet setelah aktivitas digital berakhir.",
 "Saya kesulitan berhenti menggunakan perangkat digital ketika waktu istirahat atau tidur tiba.",
 "Aktivitas digital mengurangi waktu yang saya sediakan untuk tidur atau pemulihan.",
 "Saya kesulitan menetapkan batas penggunaan perangkat saat bersama keluarga, teman, atau orang terdekat.",
 "Saya belum memiliki kebiasaan yang membantu saya beristirahat dari aktivitas digital.",
 "Saya merasa aktivitas digital menggeser kegiatan luring yang penting bagi kesehatan atau keseharian saya.",
 "Saya kesulitan menyesuaikan penggunaan teknologi agar seimbang dengan kebutuhan pribadi, pekerjaan, belajar, dan relasi."
];
var instrument={
 id:"KSD-24",shortName:"KSD-24",
 title:"Formulir Eksplorasi Psikologi Kesejahteraan Digital",
 clientInstruction:instruction,scale:scale,items:items,
 exploratory:true,version:"0.1-exploratory",assessmentType:"self-report",
 targetPopulation:"Dewasa (18 tahun ke atas)",standardized:false,diagnosticUse:false,
 dimensions:dimensions,
 score:function(answers){
  var validation=window.InstrumentScoring.validateAnswers("KSD-24",answers);
  if(!validation.ok)return {total:null,domains:[],display:"Belum dapat dihitung — "+validation.message,level:"Belum dapat diinterpretasikan",severity:"incomplete",scoringStatus:"incomplete",validation:validation};
  var domains=dimensions.map(function(d){
   var values=d.itemNumbers.map(function(n){return answers[n-1];});
   var total=values.reduce(function(a,b){return a+b;},0);
   return {name:d.name,total:total,range:"0–24",mean:Number((total/6).toFixed(2)),itemCount:6};
  });
  var total=answers.reduce(function(a,b){return a+b;},0);
  return {
   total:total,totalRange:"0–96",domains:domains,
   display:"Skor frekuensi pengalaman digital yang dilaporkan "+total+"/96 | "+domains.map(function(d){return d.name+": "+d.total+"/24 (rerata "+d.mean+"/4)";}).join(" | "),
   level:"Ringkasan frekuensi deskriptif; tidak ada norma, cut-off, kategori keparahan, atau diagnosis.",
   severity:"descriptive",scoringStatus:"scored",validation:validation,
   interpretationNote:"KSD-24 adalah formulir eksploratif orisinal yang belum tervalidasi. Skor hanya merangkum frekuensi pengalaman yang dilaporkan pada empat domain; bukan ukuran kecanduan, gangguan mental, produktivitas, atau diagnosis. Skor tidak boleh digunakan untuk memberi label atau mengambil keputusan berisiko tinggi. Tafsirkan bersama konteks kebutuhan pekerjaan/pendidikan, aksesibilitas, kondisi sosial, budaya, pola tidur, relasi, dan tujuan penggunaan teknologi. Durasi layar saja tidak menentukan apakah penggunaan digital bermasalah. Tinjau jawaban per butir dan sepakati perubahan perilaku yang realistis bersama klien."
  };
 }
};
if(items.length!==24 || dimensions.length!==4 || dimensions.some(function(d){return d.itemNumbers.length!==6;})) throw new Error("Struktur KSD-24 tidak valid.");
INSTRUMENTS[instrument.id]=instrument;
window.PsychologySession23Catalog=Object.freeze({version:"0.1-exploratory",sessionKey:"sesi23",instrumentIds:["KSD-24"],itemCount:24,dimensionCount:4,assessmentType:"self-report",standardized:false,diagnosticUse:false,aggregateScore:"descriptive-only"});
})();
