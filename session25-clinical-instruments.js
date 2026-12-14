/* Sesi 25 — CECA.Q (adaptasi kerja dari PDF pengguna) dan lembar administrasi TAT.
 * TAT memerlukan kartu gambar resmi yang ditampilkan pemeriksa secara terpisah.
 * Deskripsi kartu bukan reproduksi kartu; tidak ada interpretasi proyektif otomatis.
 */
(function(){
"use strict";
if(typeof INSTRUMENTS==="undefined"||!window.InstrumentScoring)throw new Error("Bank instrumen/validator belum tersedia.");
var yesNo=[{value:0,label:"Tidak"},{value:1,label:"Ya"},{value:-1,label:"Tidak ingin menjawab"}];
var ageScale=Array.from({length:16},function(_,i){return{value:i+1,label:"Usia "+(i+1)+" tahun"};}).concat([{value:-1,label:"Tidak ingin menjawab"}]);
var likert=[1,2,3,4,5].map(function(v){return{value:v,label:["Tidak sama sekali","Jarang","Ragu-ragu / kadang-kadang","Sering","Ya, sangat benar"][v-1]};}).concat([{value:-1,label:"Tidak ingin menjawab"}]);
var parentItems=[
"Ia sangat sulit untuk dipuaskan atau dibuat senang oleh saya.",
"Ia tertarik pada siapa saja teman-teman saya.",
"Ia tertarik pada keadaan dan perkembangan saya di sekolah.",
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
"Siapakah figur ibu/pengasuh utama yang paling lama membesarkan Anda sebelum usia 17 tahun?",
"Siapakah figur ayah/pengasuh utama yang paling lama membesarkan Anda sebelum usia 17 tahun?",
"Apakah ibu atau figur pengganti ibu meninggal sebelum Anda berusia 17 tahun?",
"Apakah ayah atau figur pengganti ayah meninggal sebelum Anda berusia 17 tahun?",
"Apakah Anda pernah berpisah dari salah satu atau kedua orang tua/pengasuh selama satu tahun atau lebih sebelum usia 17 tahun?",
"Apakah figur ibu/pengganti ibu pernah tidak tinggal bersama Anda selama satu tahun atau lebih?",
"Apakah figur ayah/pengganti ayah pernah tidak tinggal bersama Anda selama satu tahun atau lebih?"
];
var caregiverScale=[{value:0,label:"Tidak ada figur tersebut"},{value:1,label:"Orang tua kandung"},{value:2,label:"Orang tua tiri"},{value:3,label:"Orang tua angkat/adopsi"},{value:4,label:"Kerabat lain"},{value:5,label:"Pengasuh lain"},{value:-1,label:"Tidak ingin menjawab"}];
var scales=cecaItems.map(function(_,i){return i<2?caregiverScale:yesNo;});
var motherStart=cecaItems.length;
parentItems.forEach(function(q){cecaItems.push("Figur ibu: "+q);scales.push(likert);});
var fatherStart=cecaItems.length;
parentItems.forEach(function(q){cecaItems.push("Figur ayah: "+q);scales.push(likert);});
var physicalScreen=cecaItems.length;cecaItems.push("Sebelum usia 17 tahun, apakah Anda pernah dipukul berulang kali dengan benda, ditinju, ditendang, atau dibakar oleh salah satu orang tua/pengasuh?");scales.push(yesNo);
var physicalDetail={};
["ibu","ayah"].forEach(function(role){
 physicalDetail[role]=[];
 ["Pada usia berapa kejadian pertama kali dimulai?","Seberapa sering kekerasan terjadi?","Apakah digunakan benda atau pukulan keras?","Apakah Anda mengalami cedera (misalnya memar berat, luka berdarah, atau patah tulang)?","Apakah pelaku tampak kehilangan kendali emosi/kemarahan saat melakukannya?"].forEach(function(q,i){
  physicalDetail[role].push(cecaItems.length);cecaItems.push("Rincian kekerasan fisik — figur "+role+": "+q);
  scales.push(i===0?ageScale:i===1?[{value:0,label:"Sesekali"},{value:1,label:"Sering"},{value:-1,label:"Tidak ingin menjawab"}]:yesNo);
 });
});
var sexualScreen=cecaItems.length;
["Sebelum usia 17 tahun, apakah Anda pernah mengalami pengalaman seksual yang tidak Anda inginkan dengan siapa pun?","Sebelum usia 17 tahun, apakah orang dewasa atau seseorang yang jauh lebih tua pernah memaksa atau membujuk Anda melakukan kontak fisik/seksual?","Sebelum usia 17 tahun, apakah Anda pernah melakukan hubungan seksual atau kontak intim dengan seseorang yang memiliki hubungan keluarga/kerabat?"].forEach(function(q){cecaItems.push(q);scales.push(yesNo);});
var sexualDetail=[];
["Usia Anda saat peristiwa dimulai","Apakah Anda mengenal pelaku tersebut?","Apakah pelaku anggota keluarga/kerabat?","Apakah pelaku tinggal serumah dengan Anda saat itu?","Apakah peristiwa terjadi lebih dari satu kali?","Apakah melibatkan sentuhan fisik langsung?","Apakah melibatkan penetrasi atau hubungan seksual penuh?","Apakah pelaku menggunakan paksaan fisik atau ancaman?"].forEach(function(q,i){
 sexualDetail.push(cecaItems.length);cecaItems.push("Rincian pengalaman seksual — pengalaman pertama/terberat: "+q);scales.push(i===0?ageScale:yesNo);
});
var sexualOther=[];
["Usia Anda saat pengalaman lain/terberat","Apakah Anda mengenal pelaku?","Apakah pelaku anggota keluarga/kerabat?","Apakah pelaku tinggal serumah dengan Anda saat itu?","Apakah peristiwa terjadi lebih dari satu kali?","Apakah melibatkan sentuhan fisik langsung?","Apakah melibatkan penetrasi atau hubungan seksual penuh?","Apakah pelaku menggunakan paksaan fisik atau ancaman?"].forEach(function(q,i){
 sexualOther.push(cecaItems.length);cecaItems.push("Rincian pengalaman lain/terberat — "+q);scales.push(i===0?ageScale:yesNo);
});
function parentScores(a,start){
 var anti=[0,3,4,9,11,13,15,5],neg=[1,2,6,7,8,10,12,14],reverse={1:true,2:true,5:true,7:true,8:true,10:true,14:true};
 function sum(indices){var vals=indices.map(function(i){var v=a[start+i];return reverse[i]?6-v:v;});return vals.every(function(v){return Number.isInteger(v)&&v>=1&&v<=5;})?vals.reduce(function(x,y){return x+y;},0):null;}
 return {antipathy:sum(anti),neglect:sum(neg)};
}
function cecaScore(a){
 var m=parentScores(a,motherStart),f=parentScores(a,fatherStart);
 var physical=[physicalDetail.ibu,physicalDetail.ayah].some(function(ix){return a[physicalScreen]===1&&ix.slice(2).some(function(i){return a[i]===1;});});
 var sexualAnswered=[a[sexualScreen],a[sexualScreen+1],a[sexualScreen+2]].some(function(v){return v===1;});
 var sexualConfirmed=sexualAnswered&&[sexualDetail,sexualOther].some(function(ix){return [ix[5],ix[6],ix[7]].some(function(i){return a[i]===1;});});
 var answered=a.filter(function(v){return v!==null&&v!==undefined&&v!==-1;}).length;
 return {total:null,numericScoreAvailable:false,answeredCount:answered,skippedCount:a.length-answered,display:"CECA.Q: "+answered+" dari "+a.length+" respons tercatat",level:"Deskriptif; telaah profesional diperlukan",severity:"descriptive",assessmentType:"retrospective-care-abuse",exploratory:true,subscales:{figurIbu:m,figurAyah:f},screeningFlags:{kekerasanFisik:physical?"Perlu ditelaah":"Tidak terkonfirmasi dari aturan ringkas ini",pengalamanSeksual:sexualConfirmed?"Perlu ditelaah":"Tidak terkonfirmasi dari aturan ringkas ini"},thresholdReview:{antipatiIbu:m.antipathy!==null&&m.antipathy>=25,antipatiAyah:f.antipathy!==null&&f.antipathy>=25,pengabaianIbu:m.neglect!==null&&m.neglect>=22,pengabaianAyah:f.neglect!==null&&f.neglect>=24},interpretationNote:"Adaptasi Bahasa Indonesia dari lembar kerja yang diunggah. Ambang dan butir pembalikan mengikuti lembar tersebut, tetapi belum ada bukti validasi psikometrik adaptasi ini. Jangan gunakan sebagai diagnosis atau bukti objektif; tinjau jawaban, konteks, dan keselamatan bersama klien."};
}
INSTRUMENTS["CECAQ-ID-WORKING"]={id:"CECAQ-ID-WORKING",shortName:"CECA.Q — Adaptasi Indonesia (lembar kerja)",title:"Kuesioner Retrospektif Pengalaman Masa Kanak-kanak — CECA.Q",type:"standard",clientInstruction:"Pertanyaan membahas pengalaman sebelum usia 17 tahun. Anda boleh memilih 'Tidak ingin menjawab' pada setiap butir, meminta jeda, atau menghentikan pengisian. Isi hanya sejauh terasa aman. Formulir ini adalah adaptasi kerja dari dokumen yang diberikan dan belum divalidasi sebagai versi Bahasa Indonesia.",items:cecaItems,scale:yesNo,itemScales:scales,score:cecaScore};
var tatCards=["Seorang anak laki-laki memandang biola yang tergeletak di atas meja.","Pemandangan pedesaan: seorang gadis memegang buku; di belakang tampak pria bekerja di ladang dan wanita yang lebih tua.","Figur dengan kepala tertunduk dan benda di lantai di sampingnya (gunakan kartu resmi sesuai kelompok sasaran).","Seorang wanita memegang bahu seorang pria yang memalingkan wajah seolah hendak menjauh.","Seorang wanita paruh baya berdiri di ambang pintu yang setengah terbuka dan menengok ke dalam ruangan.","Figur dewasa yang lebih tua berdiri membelakangi seorang pria muda yang tampak cemas (gunakan kartu resmi sesuai kelompok sasaran).","Seorang figur dewasa berbicara atau membacakan buku kepada anak yang memalingkan pandangan (gunakan kartu resmi sesuai kelompok sasaran).","Seorang remaja memandang ke depan; di latar belakang tampak adegan operasi bedah (gunakan kartu resmi sesuai kelompok sasaran).","Sekelompok pria beristirahat di lapangan terbuka atau seseorang mengamati orang lain dari kejauhan (pilih kartu resmi sesuai kelompok sasaran).","Kepala seorang wanita muda bersandar pada bahu seorang pria.","Pemandangan jurang berbatu yang gelap dan curam dengan figur kecil dan bentuk samar di kejauhan.","Figur berbaring dengan mata terpejam sementara figur lain berdiri di dekatnya (gunakan kartu resmi sesuai kelompok sasaran).","Seorang pria berdiri dengan kepala tertunduk; di belakangnya tampak figur lain di tempat tidur (gunakan kartu resmi sesuai kelompok sasaran).","Siluet seseorang di jendela terbuka yang terang di tengah ruangan gelap.","Seorang pria berdiri di antara batu nisan di pemakaman.","Kartu kosong: bayangkan ada gambar di sana dan ceritakan secara terperinci.","Seseorang memanjat tali atau berada di jembatan di atas air (gunakan kartu resmi sesuai kelompok sasaran).","Seseorang dicengkeram dari belakang atau menopang orang lain di tangga (gunakan kartu resmi sesuai kelompok sasaran).","Kabin tertutup salju di bawah awan badai dan bentuk samar di langit malam.","Sosok bersandar pada tiang lampu jalan pada malam berkabut."];
var tatItems=tatCards.map(function(card,i){return "Kartu TAT "+(i+1)+": "+card+" Setelah pemeriksa menampilkan kartu stimulus resmi, catat cerita klien secara verbatim (masa lalu, kejadian kini, pikiran/perasaan tokoh, dan akhir cerita).";});
INSTRUMENTS["TAT-ADMIN-20"]={id:"TAT-ADMIN-20",shortName:"TAT — Lembar Administrasi 20 kartu",title:"Thematic Apperception Test (TAT) — Pencatatan Narasi Terstruktur",type:"free-text",maxLength:6000,scale:[{value:"text",label:"Jawaban naratif"},{value:"skip",label:"Lewati kartu"}],clientInstruction:"Instrumen ini diadministrasikan oleh pemeriksa. Pemeriksa harus menampilkan kartu gambar TAT resmi yang sesuai dan memiliki hak penggunaan; teks pada layar hanya penanda kartu, bukan pengganti gambar. Ceritakan apa yang terjadi sebelumnya, apa yang sedang terjadi, apa yang dipikirkan/dirasakan tokoh, dan bagaimana akhirnya. Pemeriksa mencatat verbatim. Klien dapat meminta jeda atau melewati kartu.",items:tatItems,score:function(a){var n=a.filter(function(v){return typeof v==="string"&&v.trim();}).length;return{total:null,numericScoreAvailable:false,answeredCount:n,skippedCount:a.length-n,display:"Narasi TAT tercatat: "+n+" dari "+a.length+" kartu",level:"Analisis kualitatif oleh pemeriksa",severity:"descriptive",assessmentType:"projective-narrative-record",exploratory:true,interpretationNote:"Lembar pencatatan tidak menggantikan kartu stimulus resmi, manual administrasi, atau pelatihan TAT. Tidak ada inferensi otomatis tentang alam bawah sadar, trauma, atau diagnosis. Interpretasi harus dilakukan psikolog terlatih dan diintegrasikan dengan sumber data lain."};}};
window.Session25ClinicalCatalog=Object.freeze({version:"0.1-working-adaptation",sessionKey:"sesi25",cecaqItemCount:cecaItems.length,tatCardSlots:tatItems.length,cecaqStandardized:false,tatImageCardsIncluded:false,numericScoring:false});
})();