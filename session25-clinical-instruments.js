/* Sesi 25 — CECA.Q (adaptasi kerja dari PDF pengguna) dan lembar administrasi TAT.
 * TAT memerlukan kartu gambar resmi yang ditampilkan pemeriksa secara terpisah.
 * Deskripsi kartu bukan reproduksi kartu; tidak ada interpretasi proyektif otomatis.
 */
(function(){
"use strict";
if(typeof INSTRUMENTS==="undefined"||!window.InstrumentScoring)throw new Error("Bank instrumen/validator belum tersedia.");
var yesNo=[{value:0,label:"Tidak"},{value:1,label:"Ya"},{value:-1,label:"Tidak ingin menjawab"}];
var ageScale=Array.from({length:17},function(_,i){return{value:i,label:"Usia "+i+" tahun"};}).concat([{value:-2,label:"Tidak berlaku / tidak terjadi"},{value:-1,label:"Tidak ingin menjawab"}]);
var likert=[1,2,3,4,5].map(function(v){return{value:v,label:["Tidak sama sekali","Jarang","Ragu-ragu / kadang-kadang","Sering","Ya, sangat benar"][v-1]};}).concat([{value:-1,label:"Tidak ingin menjawab"}]);
var caregiverScale=[{value:0,label:"Tidak ada figur tersebut"},{value:1,label:"Orang tua kandung"},{value:2,label:"Orang tua tiri"},{value:3,label:"Orang tua angkat/adopsi"},{value:4,label:"Kerabat lain"},{value:5,label:"Pengasuh panti / lainnya"},{value:-1,label:"Tidak ingin menjawab"}];
var parentItems=[
"Ia sangat sulit untuk dipuaskan atau dibuat senang oleh saya.",
"Ia tertarik pada siapa saja teman-teman saya.",
"Ia tertarik pada bagaimana keadaan dan perkembangan saya di sekolah.",
"Ia sering mengkritik saya.",
"Ia membuat saya merasa tidak diinginkan.",
"Ia berusaha membuat saya merasa lebih baik ketika saya sedang sedih atau kesal.",
"Ia sering tidak peduli dengan keberadaan saya atau apa yang sedang saya lakukan.",
"Ia biasanya tahu di mana saya berada ketika saya sedang keluar rumah.",
"Ia peduli jika saya jatuh sakit atau mengalami cedera.",
"Ia sering kali tidak menyukai saya.",
"Ia merawat saya dengan baik dan memperhatikan kebutuhan dasar saya (makan, pakaian).",
"Ia kadang-kadang tampak tidak menyukai saya tanpa alasan yang jelas.",
"Ia sering meninggalkan saya sendirian tanpa pengawasan pada usia yang masih terlalu kecil.",
"Ia bersikap bermusuhan atau dingin terhadap saya.",
"Ia selalu siap sedia dan ada ketika saya membutuhkannya.",
"Ia sering memperlakukan saya secara tidak adil dibandingkan saudara yang lain."
];
var cecaItems=[
"1A. Figur ibu/pengasuh utama yang paling lama membesarkan Anda sebelum usia 17 tahun.",
"1A. Figur ayah/pengasuh utama yang paling lama membesarkan Anda sebelum usia 17 tahun.",
"1B. Apakah ibu atau ayah Anda meninggal dunia sebelum Anda berusia 17 tahun?",
"1B. Jika ya, pada usia berapa peristiwa kematian orang tua tersebut terjadi?",
"1B. Apakah Anda pernah berpisah dari salah satu atau kedua orang tua selama 1 tahun atau lebih (misalnya perceraian, dirawat di rumah sakit, atau diasuh kerabat)?",
"1B. Jika ya, pada usia berapa perpisahan tersebut terjadi?"
];
var scales=cecaItems.map(function(_,i){return i<2?caregiverScale:i===3||i===5?ageScale:yesNo;});
var motherStart=cecaItems.length;
parentItems.forEach(function(q){cecaItems.push("Figur ibu: "+q);scales.push(likert.concat([{value:-2,label:"Tidak memiliki figur ibu ini"}]));});
var fatherStart=cecaItems.length;
parentItems.forEach(function(q){cecaItems.push("Figur ayah: "+q);scales.push(likert.concat([{value:-2,label:"Tidak memiliki figur ayah ini"}]));});
var physicalScreen=cecaItems.length;cecaItems.push("Bagian 4A. Sebelum usia 17 tahun, apakah Anda pernah dipukul berulang kali dengan benda (misalnya ikat pinggang, tongkat, rotan), ditinju, ditendang, atau dibakar oleh salah satu atau kedua orang tua/pengasuh?");scales.push(yesNo);
var physicalDetail={};
["ibu","ayah"].forEach(function(role){
 physicalDetail[role]=[];
 ["Pada usia berapa kejadian pertama kali dimulai?","Seberapa sering pemukulan/kekerasan terjadi?","Apakah pemukulan dilakukan dengan alat atau pukulan keras?","Apakah Anda mengalami cedera (memar berat, luka berdarah, patah tulang)?","Apakah pelaku tampak kehilangan kendali emosi/kemarahan saat melakukannya?"].forEach(function(q,i){
  physicalDetail[role].push(cecaItems.length);cecaItems.push("Rincian kekerasan fisik — figur "+role+": "+q);
  scales.push(i===0?ageScale:i===1?[{value:0,label:"Sesekali"},{value:1,label:"Sering"},{value:-1,label:"Tidak ingin menjawab"}]:yesNo);
 });
});
var sexualScreen=cecaItems.length;
["Bagian 5. Sebelum usia 17 tahun, apakah Anda pernah mengalami pengalaman seksual yang tidak Anda inginkan dengan siapa pun?","Bagian 5. Sebelum usia 17 tahun, apakah orang dewasa atau seseorang yang jauh lebih tua pernah memaksa atau membujuk Anda melakukan kontak fisik/seksual?","Bagian 5. Sebelum usia 17 tahun, apakah Anda pernah melakukan hubungan seksual atau kontak intim dengan seseorang yang memiliki hubungan keluarga/kerabat?"].forEach(function(q){cecaItems.push(q);scales.push(yesNo);});
var sexualDetail=[],sexualOther=[];
function addSexualDetail(target,label){
 ["Usia Anda saat peristiwa dimulai","Apakah Anda mengenal pelaku tersebut?","Apakah pelaku anggota keluarga/kerabat?","Apakah pelaku tinggal serumah dengan Anda saat itu?","Apakah peristiwa terjadi lebih dari satu kali?","Apakah melibatkan sentuhan fisik langsung pada tubuh Anda atau tubuh pelaku?","Apakah melibatkan penetrasi atau hubungan seksual penuh?","Apakah pelaku menggunakan paksaan fisik atau ancaman?"].forEach(function(q,i){
  target.push(cecaItems.length);cecaItems.push(label+": "+q);scales.push(i===0?ageScale:yesNo);
 });
}
addSexualDetail(sexualDetail,"Rincian pengalaman seksual — pengalaman pertama");
addSexualDetail(sexualOther,"Rincian pengalaman seksual — pengalaman lain/terberat");
function parentScores(a,start,caregiverIndex){
 var anti=[0,3,4,9,11,13,15,5],neg=[1,2,6,7,8,10,12,14],reverse={1:true,2:true,5:true,7:true,8:true,10:true,14:true};
 if(a[caregiverIndex]===0||a[caregiverIndex]===-1)return{antipathy:null,neglect:null};
 function sum(indices){var vals=indices.map(function(i){var v=a[start+i];return reverse[i]?6-v:v;});return vals.every(function(v){return Number.isInteger(v)&&v>=1&&v<=5;})?vals.reduce(function(x,y){return x+y;},0):null;}
 return {antipathy:sum(anti),neglect:sum(neg)};
}
function cecaScore(a){
 var m=parentScores(a,motherStart,0),f=parentScores(a,fatherStart,1);
 var physicalSeverityMother=physicalDetail.ibu.slice(2).filter(function(i){return a[i]===1;}).length;
 var physicalSeverityFather=physicalDetail.ayah.slice(2).filter(function(i){return a[i]===1;}).length;
 var physicalIndicators=physicalSeverityMother+physicalSeverityFather;
 var physical=a[physicalScreen]===1&&physicalIndicators>0;
 var sexualAnswered=[a[sexualScreen],a[sexualScreen+1],a[sexualScreen+2]].some(function(v){return v===1;});
 var sexualConfirmed=sexualAnswered&&[sexualDetail,sexualOther].some(function(ix){return [ix[5],ix[6],ix[7]].some(function(i){return a[i]===1;});});
 var sexualSeverityFirst=sexualDetail.slice(1).filter(function(i){return a[i]===1;}).length;
 var sexualSeverityOther=sexualOther.slice(1).filter(function(i){return a[i]===1;}).length;
 var answered=a.filter(function(v){return v!==null&&v!==undefined&&v!==-1;}).length;
 return {total:null,numericScoreAvailable:false,answeredCount:answered,skippedCount:a.length-answered,display:"CECA.Q: "+answered+" dari "+a.length+" respons tercatat",level:"Deskriptif; telaah profesional diperlukan",severity:"descriptive",assessmentType:"retrospective-care-abuse",exploratory:true,subscales:{figurIbu:m,figurAyah:f},screeningFlags:{kekerasanFisik:physical?"Perlu ditelaah":"Tidak terkonfirmasi dari aturan ringkas ini",pengalamanSeksual:sexualConfirmed?"Perlu ditelaah":"Tidak terkonfirmasi dari aturan ringkas ini"},severityIndicators:{kekerasanFisikIbu:physicalSeverityMother,kekerasanFisikAyah:physicalSeverityFather,kekerasanSeksualPengalamanPertama:sexualSeverityFirst,kekerasanSeksualPengalamanLain:sexualSeverityOther},thresholdReview:{antipatiIbu:m.antipathy!==null&&m.antipathy>=25,antipatiAyah:f.antipathy!==null&&f.antipathy>=25,pengabaianIbu:m.neglect!==null&&m.neglect>=22,pengabaianAyah:f.neglect!==null&&f.neglect>=24},interpretationNote:"Adaptasi Bahasa Indonesia dari lembar kerja yang diunggah. Ambang dan butir pembalikan mengikuti lembar tersebut, tetapi belum ada bukti validasi psikometrik adaptasi ini. Jangan gunakan sebagai diagnosis atau bukti objektif; tinjau jawaban, konteks, dan keselamatan bersama klien."};
}
INSTRUMENTS["CECAQ-ID-WORKING"]={id:"CECAQ-ID-WORKING",shortName:"CECA.Q — Adaptasi Indonesia (lembar kerja)",title:"Kuesioner Retrospektif Pengalaman Masa Kanak-kanak — CECA.Q",type:"standard",clientInstruction:"Pertanyaan membahas pengalaman sebelum usia 17 tahun dan memerlukan informed consent tertulis serta pendampingan profesional. Anda boleh memilih 'Tidak ingin menjawab', memilih 'Tidak berlaku' pada usia yang tidak relevan, meminta jeda, atau menghentikan pengisian. Jika tidak memiliki figur ibu/ayah, pilih 'Tidak memiliki figur ini' pada butir pengasuhan terkait. Isi hanya sejauh terasa aman. Formulir ini adalah adaptasi kerja dari dokumen CECA.Q Bahasa Indonesia yang diberikan dan belum memiliki validasi psikometrik lokal.",items:cecaItems,scale:yesNo,itemScales:scales,score:cecaScore};
var tatCards=[
 {code:"1",description:"Seorang anak laki-laki memandang biola yang tergeletak di atas meja di depannya."},
 {code:"2",description:"Pemandangan pedesaan: seorang gadis memegang buku di latar depan; di belakang tampak pria bekerja di ladang dan wanita yang lebih tua memandang."},
 {code:"3BM / 3GF",description:"Pilih varian sesuai sasaran: 3BM — figur bersandar dengan kepala tertunduk pada lengan di bangku, benda menyerupai pistol di lantai; 3GF — wanita muda menunduk, menutupi wajah, tangan lain memegang pintu kayu."},
 {code:"4",description:"Seorang wanita memegang bahu seorang pria yang memalingkan wajah dan tubuh seolah hendak menjauh."},
 {code:"5",description:"Seorang wanita paruh baya berdiri di ambang pintu setengah terbuka dan menengok ke dalam ruangan."},
 {code:"6BM / 6GF",description:"Pilih varian sesuai sasaran: 6BM — wanita lanjut usia membelakangi pria muda jangkung yang menunduk cemas; 6GF — wanita muda di ujung sofa menoleh kepada pria lebih tua berpipa."},
 {code:"7BM / 7GF",description:"Pilih varian sesuai sasaran: 7BM — pria beruban menatap serius pria muda yang murung; 7GF — wanita dewasa membacakan buku/berbicara kepada gadis kecil yang memegang boneka dan memalingkan pandangan."},
 {code:"8BM / 8GF",description:"Pilih varian sesuai sasaran: 8BM — remaja laki-laki menatap ke depan, adegan operasi bedah samar di latar; 8GF — wanita muda termenung dengan dagu bertumpu pada tangan."},
 {code:"9BM / 9GF",description:"Pilih varian sesuai sasaran: 9BM — empat pria pekerja beristirahat di rumput; 9GF — wanita muda bersembunyi di balik pohon mengamati wanita lain berlari di pantai."},
 {code:"10",description:"Kepala seorang wanita muda bersandar lembut pada bahu seorang pria dalam pencahayaan redup."},
 {code:"11",description:"Jurang berbatu gelap dan curam dengan jalan setapak, figur kecil di jembatan, dan sosok mirip naga di tebing."},
 {code:"12M / 12F / 12BG",description:"Pilih varian sesuai sasaran: 12M — pria muda berbaring di dipan, pria tua berdiri membungkuk di atas wajahnya; 12F — wanita muda di depan dan wanita tua berkerudung di belakang; 12BG — perahu tertambat di tepi sungai di hutan sepi."},
 {code:"13MF / 13B / 13G",description:"Pilih varian sesuai sasaran: 13MF — pria muda menunduk menutupi wajah, figur wanita terbaring di tempat tidur; 13B — anak laki-laki di ambang pintu kabin; 13G — gadis kecil menaiki tangga berliku."},
 {code:"14",description:"Siluet pria di jendela terbuka yang terang di tengah ruangan gelap."},
 {code:"15",description:"Pria kurus berwajah muram berdiri dengan tangan terkatup di antara batu nisan di pemakaman."},
 {code:"16",description:"Kartu putih kosong sepenuhnya tanpa gambar. Pemeriksa menggunakan instruksi khusus kartu kosong."},
 {code:"17BM / 17GF",description:"Pilih varian sesuai sasaran: 17BM — pria bertelanjang dada memanjat tali; 17GF — jembatan di atas air, figur wanita memandang ke bawah dan pria mengangkut barang."},
 {code:"18BM / 18GF",description:"Pilih varian sesuai sasaran: 18BM — pria dicengkeram dari belakang oleh tiga tangan; 18GF — wanita mencekik atau menopang wanita lain di tangga."},
 {code:"19",description:"Lukisan surealis kabin tertutup salju tebal di bawah awan badai dan bentuk mirip hantu di langit malam."},
 {code:"20",description:"Sosok pria bersandar di tiang lampu jalan pada malam berkabut dan remang-remang."}
];
var tatItems=tatCards.map(function(card,i){return "Slot kartu "+(i+1)+" — kode "+card.code+". Pemeriksa menampilkan kartu stimulus resmi yang sesuai (deskripsi visual tidak ditampilkan kepada klien). Catat waktu reaksi, transkrip cerita verbatim (awal/masa lalu, kejadian kini, pikiran dan perasaan tokoh, akhir cerita), serta observasi nonverbal/intonasi dan catatan Needs–Press–Afek."+(i===15?" Gunakan instruksi khusus kartu kosong.":"");});
INSTRUMENTS["TAT-ADMIN-20"]={id:"TAT-ADMIN-20",shortName:"TAT — Lembar Administrasi 20 kartu",title:"Thematic Apperception Test (TAT) — Pencatatan Narasi Terstruktur",type:"free-text",maxLength:6000,scale:[{value:"text",label:"Jawaban naratif"},{value:"skip",label:"Lewati kartu"}],clientInstruction:"TAT diadministrasikan secara individual oleh pemeriksa terlatih. Instruksi verbal: “Ini adalah tes imajinasi. Saya akan memperlihatkan beberapa gambar satu per satu. Buatlah cerita untuk setiap gambar: apa yang mengarah pada peristiwa itu, apa yang sedang terjadi, apa yang dirasakan/dipikirkan tokoh, dan bagaimana akhirnya. Ungkapkan pikiran Anda secara bebas. Anda memiliki waktu sekitar lima menit untuk setiap gambar.” Pemeriksa memilih varian kartu sesuai sasaran, menampilkan kartu stimulus resmi yang sah, dan mencatat respons verbatim. Aplikasi tidak menampilkan atau menggantikan gambar kartu. Pemeriksa dapat memilih 8–12 kartu atau rangkaian 20 kartu sesuai rencana. Untuk kartu 16, katakan: “Coba lihat apa yang dapat Anda lihat pada kartu kosong ini. Bayangkan ada sebuah gambar di sana dan ceritakan kepada saya secara terperinci.” Catat waktu reaksi, jeda, intonasi, ekspresi nonverbal, dan respons terhadap pertanyaan netral.",items:tatItems,score:function(a){var n=a.filter(function(v){return typeof v==="string"&&v.trim();}).length;return{total:null,numericScoreAvailable:false,answeredCount:n,skippedCount:a.length-n,display:"Narasi TAT tercatat: "+n+" dari "+a.length+" kartu",level:"Analisis kualitatif oleh pemeriksa",severity:"descriptive",assessmentType:"projective-narrative-record",exploratory:true,interpretationNote:"Lembar administrasi memerlukan kartu stimulus TAT resmi yang ditampilkan pemeriksa secara terpisah. Tidak ada inferensi otomatis tentang alam bawah sadar, trauma, atau diagnosis. Interpretasi dilakukan psikolog terlatih dan diintegrasikan dengan sumber data lain."};}};
window.Session25ClinicalCatalog=Object.freeze({version:"0.1-working-adaptation",sessionKey:"sesi25",cecaqItemCount:cecaItems.length,tatCardSlots:tatItems.length,tatCards:tatCards,cecaqStandardized:false,tatImageCardsIncluded:false,numericScoring:false});
})();