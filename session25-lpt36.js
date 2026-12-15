/* LPT-36 — Pemetaan Luka Psikologis Dewasa.
 * Formulir orisinal aplikasi; 18 domain x 2 butir.
 * Belum tervalidasi psikometrik; tidak memiliki norma, cut-off, atau fungsi diagnosis.
 * Tidak menggantikan LEC-5, PCL-5, DERS-16, WHODAS, ACE-IQ, atau wawancara klinis.
 */
(function registerLpt36(){
  "use strict";
  if(typeof INSTRUMENTS==="undefined"||!window.InstrumentScoring)throw new Error("Bank instrumen/validator belum tersedia.");
  const id="LPT-36";
  if(Object.prototype.hasOwnProperty.call(INSTRUMENTS,id))throw new Error("ID instrumen LPT-36 sudah digunakan.");
  const domains=[
    {id:"rejection",name:"Luka penolakan",items:[
      "Dalam 30 hari terakhir, pengalaman ditolak atau tidak diterima masih memengaruhi cara saya memandang diri sendiri.",
      "Dalam 30 hari terakhir, penolakan kecil dari orang lain terasa sangat terkait dengan pengalaman menyakitkan sebelumnya."
    ]},
    {id:"abandonment",name:"Luka pengabaian dan ditinggalkan",items:[
      "Dalam 30 hari terakhir, saya merasa perlu bersiap menghadapi kemungkinan ditinggalkan oleh orang yang dekat dengan saya.",
      "Dalam 30 hari terakhir, pengalaman kurang mendapat perhatian atau dukungan masih memengaruhi kebutuhan saya akan kedekatan."
    ]},
    {id:"betrayal",name:"Luka pengkhianatan",items:[
      "Dalam 30 hari terakhir, pengalaman dikhianati masih memengaruhi kemampuan saya mempercayai orang lain.",
      "Dalam 30 hari terakhir, saya merasa sulit membicarakan kebutuhan atau kerentanan karena takut kepercayaan saya disalahgunakan."
    ]},
    {id:"humiliation",name:"Luka penghinaan dan perendahan",items:[
      "Dalam 30 hari terakhir, ingatan tentang pernah dipermalukan masih memengaruhi keberanian saya untuk tampil atau berbicara.",
      "Dalam 30 hari terakhir, komentar yang merendahkan membuat saya teringat pada pengalaman diperlakukan tanpa hormat."
    ]},
    {id:"worthlessness",name:"Luka ketidakberhargaan",items:[
      "Dalam 30 hari terakhir, saya masih merasa diri saya kurang berharga akibat cara saya pernah diperlakukan.",
      "Dalam 30 hari terakhir, saya sulit menerima penghargaan atau kebaikan karena merasa tidak pantas menerimanya."
    ]},
    {id:"emotional_safety",name:"Luka ketidakamanan emosional",items:[
      "Dalam 30 hari terakhir, saya sulit merasa tenang ketika berada dekat orang yang pernah membuat saya takut atau tertekan.",
      "Dalam 30 hari terakhir, saya merasa harus terus menjaga sikap atau menyembunyikan perasaan agar tidak memicu reaksi orang lain."
    ]},
    {id:"verbal_harm",name:"Dampak kekerasan verbal",items:[
      "Dalam 30 hari terakhir, kata-kata kasar atau hinaan yang pernah saya terima masih memengaruhi penilaian saya terhadap diri sendiri.",
      "Dalam 30 hari terakhir, saya masih kesulitan menyampaikan pendapat karena pernah direndahkan melalui ucapan."
    ]},
    {id:"physical_harm",name:"Dampak kekerasan fisik",items:[
      "Dalam 30 hari terakhir, pengalaman pernah disakiti secara fisik masih memengaruhi rasa aman saya terhadap tubuh dan ruang pribadi.",
      "Dalam 30 hari terakhir, saya membutuhkan waktu atau jarak lebih untuk merasa aman ketika seseorang mendekat atau bergerak secara tiba-tiba."
    ]},
    {id:"boundary_violation",name:"Pelanggaran batas pribadi",items:[
      "Dalam 30 hari terakhir, saya merasa sulit mengatakan tidak ketika seseorang melampaui batas pribadi saya.",
      "Dalam 30 hari terakhir, saya merasa bersalah atau takut ketika berusaha menjaga privasi dan batas pribadi."
    ]},
    {id:"sexual_harm",name:"Dampak pengalaman seksual yang tidak diinginkan",items:[
      "Dalam 30 hari terakhir, pengalaman seksual yang tidak saya inginkan masih memengaruhi rasa aman atau kendali atas tubuh saya.",
      "Dalam 30 hari terakhir, saya merasa perlu menetapkan batas atau meminta dukungan khusus terkait kedekatan fisik atau seksual."
    ]},
    {id:"caregiving",name:"Luka pengasuhan dan pengabaian kebutuhan",items:[
      "Dalam 30 hari terakhir, pengalaman tumbuh tanpa dukungan atau perhatian yang saya butuhkan masih memengaruhi cara saya meminta bantuan.",
      "Dalam 30 hari terakhir, saya merasa harus mengurus semuanya sendiri meskipun sebenarnya membutuhkan dukungan."
    ]},
    {id:"bullying_discrimination",name:"Luka perundungan dan diskriminasi",items:[
      "Dalam 30 hari terakhir, pengalaman dirundung atau didiskriminasi masih memengaruhi rasa aman saya dalam kelompok atau lingkungan sosial.",
      "Dalam 30 hari terakhir, saya merasa perlu menyembunyikan bagian dari diri saya untuk menghindari penolakan atau perlakuan tidak adil."
    ]},
    {id:"romantic_relationship",name:"Luka hubungan romantis",items:[
      "Dalam 30 hari terakhir, pengalaman menyakitkan dalam hubungan romantis masih memengaruhi cara saya membangun kedekatan.",
      "Dalam 30 hari terakhir, saya merasa sulit membedakan kewaspadaan yang membantu dari ketakutan yang terbawa dari hubungan sebelumnya."
    ]},
    {id:"moral_injury",name:"Luka akibat pelanggaran nilai atau moral",items:[
      "Dalam 30 hari terakhir, pengalaman ketika saya atau orang lain melanggar nilai yang sangat penting bagi saya masih membebani pikiran saya.",
      "Dalam 30 hari terakhir, saya masih bergumul dengan rasa kecewa, kehilangan makna, atau konflik batin terkait tindakan yang bertentangan dengan nilai saya."
    ]},
    {id:"shame_guilt",name:"Rasa malu, bersalah, dan menyalahkan diri",items:[
      "Dalam 30 hari terakhir, saya masih menyalahkan diri sendiri atas hal menyakitkan yang terjadi di luar kendali saya.",
      "Dalam 30 hari terakhir, rasa malu atau bersalah membuat saya enggan mencari dukungan yang sebenarnya saya perlukan."
    ]},
    {id:"identity_acceptance",name:"Identitas dan penerimaan diri",items:[
      "Dalam 30 hari terakhir, pengalaman masa lalu masih memengaruhi kemampuan saya menerima identitas, kebutuhan, atau pilihan hidup saya.",
      "Dalam 30 hari terakhir, saya merasa harus mengubah atau menyembunyikan diri agar dianggap layak diterima."
    ]},
    {id:"cumulative_exposure",name:"Dampak pengalaman menyakitkan berulang",items:[
      "Dalam 30 hari terakhir, beberapa pengalaman menyakitkan yang berbeda terasa saling berkaitan dalam memengaruhi kehidupan saya.",
      "Dalam 30 hari terakhir, akumulasi pengalaman sulit membuat saya merasa lebih terbebani dibandingkan satu kejadian secara terpisah."
    ]},
    {id:"current_relationships",name:"Dampak terhadap hubungan saat ini",items:[
      "Dalam 30 hari terakhir, pengalaman masa lalu memengaruhi cara saya membangun kepercayaan, kedekatan, atau batas dalam hubungan saat ini.",
      "Dalam 30 hari terakhir, saya melihat pola hubungan yang tidak saya inginkan terulang meskipun saya berusaha mengubahnya."
    ]}
  ];
  const items=domains.flatMap(domain=>domain.items);
  const scale=[
    {value:0,label:"Tidak pernah"},
    {value:1,label:"Jarang"},
    {value:2,label:"Kadang-kadang"},
    {value:3,label:"Sering"},
    {value:4,label:"Hampir selalu"}
  ];
  const itemScales=items.map(()=>scale.concat([{value:-1,label:"Tidak ingin menjawab"}]));
  function score(answers){
    const distribution=[0,0,0,0,0],answered=answers.filter(v=>Number.isInteger(v)&&v>=0&&v<=4).length;
    answers.forEach(v=>{if(Number.isInteger(v)&&v>=0&&v<=4)distribution[v]+=1;});
    const domainSummaries=domains.map((domain,index)=>{
      const values=answers.slice(index*2,index*2+2).filter(v=>Number.isInteger(v)&&v>=0&&v<=4);
      return {domain:domain.name,answeredCount:values.length,skippedCount:2-values.length,
        responseCounts:[0,1,2,3,4].map(value=>values.filter(v=>v===value).length)};
    });
    return {total:null,numericScoreAvailable:false,answeredCount:answered,skippedCount:36-answered,
      responseDistribution:distribution,domainSummaries,
      display:"LPT-36: "+answered+" dari 36 butir dijawab; ringkasan distribusi respons tersedia untuk telaah bersama konselor.",
      level:"Eksploratif — tanpa norma, cut-off, atau kategori klinis",severity:"descriptive",
      assessmentType:"exploratory-self-report",exploratory:true,scoringStatus:"descriptive-only",
      interpretationNote:"LPT-36 adalah formulir orisinal aplikasi yang belum menjalani telaah ahli, uji keterbacaan, validasi konstruk, reliabilitas, atau validasi lintas budaya. Distribusi dan respons per domain hanya bahan percakapan; tidak boleh ditafsirkan sebagai ukuran tingkat trauma, diagnosis, bukti kejadian, atau dasar tunggal keputusan klinis. Tidak ada skor total, norma, cut-off, maupun kategori keparahan. Klien dapat melewati butir sensitif atau menghentikan pengisian."
    };
  }
  INSTRUMENTS[id]={id,shortName:"LPT-36",title:"Pemetaan Luka Psikologis Dewasa — LPT-36 (Formulir Orisinal Aplikasi)",
    type:"standard",clientInstruction:"Formulir eksploratif untuk orang dewasa berusia 18 tahun ke atas. Jawablah berdasarkan pengalaman dan dampak yang Anda rasakan dalam 30 hari terakhir. Anda tidak diminta menceritakan detail kejadian. Tidak ada jawaban benar atau salah. Anda boleh memilih 'Tidak ingin menjawab' pada setiap butir, mengambil jeda, atau menghentikan pengisian kapan saja. Hasil bukan diagnosis dan akan dibahas bersama konselor.",
    items,scale,itemScales,score};
  window.Session25Lpt36Catalog=Object.freeze({version:"1.0.0-exploratory",sessionKey:"sesi25",instrumentIds:[id],
    itemCount:36,domainCount:18,ageMinimum:18,originalApplicationContent:true,
    standardized:false,validated:false,diagnosticUse:false,numericScoring:false,cutoffs:false,
    overlapPolicy:"Uses existing Sesi 1, 3, 18 and 20 data where relevant; does not recreate LEC-5, PCL-5, DERS-16, WHODAS 2.0, ACE-IQ, MACE-52, CECA.Q or grief measures."
  });
})();