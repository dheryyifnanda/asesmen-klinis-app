(function (global) {
  "use strict";

  const SCALE4 = [
    ["1", "Sangat Tidak Setuju (STS)"],
    ["2", "Tidak Setuju (TS)"],
    ["3", "Setuju (S)"],
    ["4", "Sangat Setuju (SS)"]
  ];
  const FREQ = [
    ["0", "Tidak pernah"],
    ["1", "Beberapa hari"],
    ["2", "Lebih dari separuh waktu"],
    ["3", "Hampir setiap hari"]
  ];
  const K1 = [
    {id:"q01",type:"single",section:"Profil Klinis",text:"Bagaimana status HIV Anda saat ini?",options:[["positif","Reaktif / positif HIV"],["belum_tes","Belum pernah tes / tidak mengetahui status"],["konfirmasi","Dalam proses konfirmasi hasil tes"]]},
    {id:"q02",type:"single",section:"Profil Klinis",text:"Kapan pertama kali Anda mengetahui status HIV?",options:[["kurang_6_bulan","Kurang dari 6 bulan"],["6_12_bulan","6 bulan–1 tahun"],["1_3_tahun","1–3 tahun"],["lebih_3_tahun","Lebih dari 3 tahun"]]},
    {id:"q03",type:"multi",section:"Profil Klinis",text:"Apakah ada kluster populasi kunci atau riwayat faktor risiko yang sesuai dengan pengalaman Anda? (Dapat memilih lebih dari satu.)",options:[["lsl","Laki-laki yang berhubungan seks dengan laki-laki (LSL)"],["pekerja_seks","Pekerja seks (WTS/WPS/pria pekerja seks)"],["penasun","Pengguna napza suntik (Penasun)"],["irt","Ibu rumah tangga (IRT) / tertular pasangan tetap"],["transgender","Waria / transgender"],["pasangan_risti","Pelanggan pekerja seks / pasangan berisiko tinggi"]]},
    {id:"q04",type:"single",section:"Kepatuhan Terapi ARV",text:"Apakah saat ini Anda sedang menjalani terapi antiretroviral (ARV)?",options:[["rutin","Ya, rutin setiap hari"],["tidak_teratur","Ya, tetapi sering terlewat / tidak teratur"],["putus_obat","Pernah menjalani, tetapi saat ini putus obat (lost to follow-up / LTFU)"],["belum_mulai","Belum memulai terapi ARV"]]},
    {id:"q05",type:"single",section:"Kepatuhan Terapi ARV",text:"Dalam 30 hari terakhir, seberapa sering Anda melewatkan dosis ARV?",options:[["0","Tidak pernah (0 kali)"],["1_2","1–2 kali"],["3_5","3–5 kali"],["lebih_5","Lebih dari 5 kali"]]},
    {id:"q06",type:"multi",section:"Kepatuhan Terapi ARV",text:"Apa saja hambatan yang pernah Anda alami dalam menjalani terapi ARV? (Dapat memilih lebih dari satu.)",options:[["lupa","Lupa minum obat"],["efek_samping","Efek samping (misalnya mual, pusing, atau mimpi buruk)"],["takut_diketahui","Takut diketahui keluarga, pasangan, atau rekan kerja"],["jenuh","Jenuh karena harus minum obat seumur hidup"],["akses","Kendala akses atau transportasi"],["tidak_ada","Tidak ada hambatan berarti"]]},
    {id:"q07",type:"single",section:"Kepatuhan Terapi ARV",text:"Kapan pemeriksaan Viral Load terakhir Anda dan bagaimana hasilnya?",options:[["tersupresi","Dalam 6 bulan terakhir — tersupresi / tidak terdeteksi"],["terdeteksi","Dalam 6 bulan terakhir — masih terdeteksi"],["lebih_1_tahun","Lebih dari 1 tahun yang lalu"],["belum_pernah","Belum pernah diperiksa"]]},
    {id:"q08",type:"single",section:"Proteksi Kesehatan Seksual",text:"Bagaimana aktivitas seksual Anda dalam 6 bulan terakhir?",options:[["aktif_satu","Aktif secara seksual dengan 1 pasangan tetap"],["aktif_multi","Aktif secara seksual dengan lebih dari 1 pasangan"],["tidak_aktif","Tidak aktif secara seksual"]]},
    {id:"q09",type:"single",section:"Proteksi Kesehatan Seksual",text:"Seberapa sering Anda menggunakan kondom saat berhubungan seksual?",options:[["selalu","Selalu (100%)"],["sering","Sering (lebih dari separuh kesempatan)"],["kadang","Kadang-kadang"],["tidak_pernah","Tidak pernah"]]},
    {id:"q10",type:"single",section:"Proteksi Kesehatan Seksual",text:"Apakah pasangan seksual utama Anda mengetahui status HIV Anda?",options:[["sudah_diberitahu","Ya, saya sudah mengungkapkannya"],["belum_takut","Belum, karena takut penolakan atau kekerasan"],["tidak_relevan","Tidak relevan / tidak memiliki pasangan"]]},
    {id:"q11",type:"single",section:"Proteksi Kesehatan Seksual",text:"Apakah Anda mengalami gejala Infeksi Menular Seksual (IMS) dalam 6 bulan terakhir?",options:[["tidak","Tidak ada gejala"],["sudah_diobati","Ya, dan sudah diperiksa / diobati"],["belum_diperiksa","Ya, tetapi belum diperiksa tenaga medis"]]},
    {id:"q12",type:"likert",section:"Stigma Diri (Internalized Stigma)",text:"Sejak mengetahui status HIV, saya merasa diri saya kotor, rusak, atau tidak berharga.",options:SCALE4},
    {id:"q13",type:"likert",section:"Stigma Diri (Internalized Stigma)",text:"Saya menyalahkan diri sendiri atau merasa sedang dihukum karena perilaku saya di masa lalu.",options:SCALE4},
    {id:"q14",type:"likert",section:"Stigma Diri (Internalized Stigma)",text:"Saya merasa malu dan berusaha menyembunyikan status HIV saya.",options:SCALE4},
    {id:"q15",type:"likert",section:"Stigma Diri (Internalized Stigma)",text:"Saya merasa tidak layak mendapatkan cinta, hubungan romantis, atau kehidupan berkeluarga.",options:SCALE4},
    {id:"q16",type:"likert",section:"Stigma Diri (Internalized Stigma)",text:"Saya menarik diri dari lingkungan sosial karena takut ditolak setelah status HIV saya diketahui.",options:SCALE4},
    {id:"q17",type:"likert",section:"Stigma Diri (Internalized Stigma)",text:"Meskipun hidup dengan HIV, saya tetap memandang diri saya berharga dan berhak menjalani kehidupan yang bermakna.",options:SCALE4,reverse:true},
    {id:"q18",type:"multi",section:"Respons Psikologis",text:"Apa reaksi emosional utama Anda pada 1–3 bulan pertama setelah mengetahui status HIV? (Dapat memilih lebih dari satu.)",options:[["syok","Syok / penyangkalan"],["sedih","Kesedihan mendalam"],["takut","Ketakutan berlebihan / kecemasan tentang kematian"],["marah","Marah"],["mati_rasa","Mati rasa secara emosional"],["menerima","Tenang / mulai menerima secara bertahap"]]},
    {id:"q19a",type:"frequency",section:"Distres Psikologis (2 Minggu Terakhir)",text:"Dalam 2 minggu terakhir, seberapa sering Anda merasa sedih, putus asa, atau kehilangan minat pada hal-hal yang biasanya disukai?",options:FREQ},
    {id:"q19b",type:"frequency",section:"Distres Psikologis (2 Minggu Terakhir)",text:"Dalam 2 minggu terakhir, seberapa sering Anda merasa cemas, gelisah, atau khawatir berlebihan?",options:FREQ},
    {id:"q19c",type:"frequency",section:"Distres Psikologis (2 Minggu Terakhir)",text:"Dalam 2 minggu terakhir, seberapa sering Anda mengalami gangguan tidur (sulit tidur, terbangun, atau mimpi buruk)?",options:FREQ},
    {id:"q19d",type:"frequency",section:"Distres Psikologis (2 Minggu Terakhir)",text:"Dalam 2 minggu terakhir, seberapa sering Anda merasa lelah secara mental, sulit berkonsentrasi, atau mudah tersinggung?",options:FREQ},
    {id:"q19e",type:"frequency",section:"Distres Psikologis (2 Minggu Terakhir)",text:"Dalam 2 minggu terakhir, seberapa sering muncul pikiran bahwa lebih baik mengakhiri hidup atau menyakiti diri sendiri?",options:FREQ,safety:true},
    {id:"q20",type:"single",section:"Penerimaan Diri",text:"Bagaimana penerimaan diri Anda saat ini terhadap diagnosis HIV?",options:[["menerima","Sudah menerima sepenuhnya sebagai kondisi kronis yang dapat dikelola"],["mulai_menerima","Mulai menerima, tetapi terkadang masih merasa tertekan"],["sulit_menerima","Sulit menerima / masih merasa terbebani"],["menghindar","Cenderung menghindari atau tidak ingin memikirkan diagnosis"]]},
    {id:"q21",type:"multi",section:"Dukungan Psikososial",text:"Dukungan psikososial apa yang saat ini tersedia bagi Anda? (Dapat memilih lebih dari satu.)",options:[["pasangan","Pasangan"],["keluarga","Keluarga inti"],["teman","Teman dekat"],["kds","Kelompok dukungan sebaya (KDS) / komunitas ODHIV"],["profesional","Tenaga kesehatan / konselor / psikolog"],["tidak_ada","Belum ada dukungan yang dirasakan"]]}
  ];

  const K2_TEXT = [
    "HIV menyerang sistem kekebalan tubuh secara bertahap. HIV berbeda dengan AIDS, yang merupakan tahap lanjut dari infeksi HIV.",
    "HIV dapat menular melalui keringat, air liur saat berbicara, penggunaan toilet bersama, atau gigitan nyamuk.",
    "Penggunaan kondom secara benar dan konsisten dapat mengurangi risiko penularan HIV.",
    "Seseorang yang tampak sehat dan bugar pasti bebas dari HIV.",
    "Berbagi jarum suntik merupakan salah satu jalur utama penularan HIV melalui darah.",
    "Berpelukan, berjabat tangan, atau menggunakan alat makan bersama ODHIV memiliki risiko tinggi menularkan HIV.",
    "Terapi antiretroviral (ARV) dapat menekan jumlah virus HIV sehingga ODHIV dapat hidup sehat dan produktif.",
    "Jika tubuh terasa sehat, ODHIV sebaiknya menghentikan ARV agar tidak mengalami ketergantungan obat.",
    "ODHIV yang patuh menjalani ARV dan mencapai jumlah virus tidak terdeteksi tidak menularkan HIV melalui hubungan seksual (U=U).",
    "Pengobatan herbal atau alternatif dapat menggantikan ARV dan menyembuhkan HIV sepenuhnya.",
    "Ibu hamil yang hidup dengan HIV dan menjalani ARV secara teratur memiliki kemungkinan besar melahirkan bayi yang HIV-negatif.",
    "ARV mempercepat kerusakan organ tubuh dan sebaiknya tidak digunakan dalam jangka panjang.",
    "ODHIV memiliki hak yang setara untuk memperoleh layanan kesehatan, pendidikan, dan pekerjaan.",
    "Orang yang tertular HIV sedang menerima hukuman karena perilaku yang tidak bermoral.",
    "Saya bersedia berteman, bersosialisasi, atau bekerja dengan rekan yang hidup dengan HIV.",
    "Keluarga yang memiliki anggota dengan HIV sebaiknya membatasi interaksi sosial demi menjaga nama baik keluarga.",
    "Dukungan keluarga dan emosional dapat membantu keberhasilan pengobatan ODHIV.",
    "Saya merasa tidak nyaman dan cenderung menghindari kontak sosial dengan tetangga yang hidup dengan HIV.",
    "Komunitas LGBTQ+ berhak diperlakukan secara manusiawi, dihormati, dan bebas dari kekerasan maupun perundungan.",
    "Komunitas LGBTQ+ merupakan pihak utama yang patut disalahkan atas meningkatnya penularan HIV.",
    "Konseling HIV dan kesehatan seksual seharusnya diberikan dengan pendekatan yang afirmatif dan menghormati LGBTQ+.",
    "Saya merasa canggung, tidak nyaman, atau memilih menjaga jarak ketika berinteraksi dengan orang LGBTQ+.",
    "Orientasi seksual atau identitas gender seseorang tidak menghilangkan hak dasarnya atas perlindungan dan layanan publik.",
    "Penolakan atau pengucilan sosial terhadap LGBTQ+ merupakan tindakan yang wajar demi ketertiban umum."
  ];
  const K2 = K2_TEXT.map((text,index)=>({
    id:"k2_"+String(index+1).padStart(2,"0"),
    no:index+1,
    type:"likert",
    section:index<6?"Pengetahuan HIV":index<12?"Literasi ARV":index<18?"Stigma terhadap ODHIV":"Sikap terhadap LGBTQ+",
    text,
    options:SCALE4,
    reverse:(index+1)%2===0
  }));

  const DEFINITIONS = {
    K1:{code:"K1",title:"Asesmen Klinis & Psikososial ODHIV",shortTitle:"ODHIV • 21 item",description:"Profil klinis, kepatuhan ARV, proteksi seksual, stigma diri, distres psikologis, dan dukungan sosial.",questions:K1},
    K2:{code:"K2",title:"Pengetahuan HIV, Literasi ARV, Stigma Sosial & Sikap LGBTQ+",shortTitle:"Masyarakat • 24 butir",description:"Pengetahuan HIV, literasi ARV, stigma terhadap ODHIV, dan sikap sosial terhadap LGBTQ+.",questions:K2}
  };

  function hasValue(value) {
    if (Array.isArray(value)) return value.length > 0;
    return value !== undefined && value !== null && value !== "";
  }
  function answeredCount(instrument,answers) {
    return DEFINITIONS[instrument].questions.filter(q=>hasValue(answers && answers[q.id])).length;
  }
  function category(value,levels) {
    if (value === null || value === undefined) return "Belum dapat dihitung";
    return levels.find(item=>value>=item.min).label;
  }
  function scoreK1(a) {
    const answered=answeredCount("K1",a);
    const dimensions=[];
    const arvMap={rutin:3,tidak_teratur:2,putus_obat:0,belum_mulai:1};
    const missedMap={"0":3,"1_2":2,"3_5":1,lebih_5:0};
    const vlMap={tersupresi:3,terdeteksi:1,lebih_1_tahun:1,belum_pernah:0};
    const arvReady=hasValue(a.q04)&&hasValue(a.q05)&&hasValue(a.q07);
    const arvScore=arvReady?arvMap[a.q04]+missedMap[a.q05]+vlMap[a.q07]:null;
    dimensions.push({id:"arv",label:"Kepatuhan Terapi ARV",score:arvScore,max:9,display:arvScore===null?"Belum lengkap":arvScore+" / 9",category:arvScore===null?"Belum lengkap":a.q04==="putus_obat"?"Putus obat (LTFU)":arvScore>=7?"Kepatuhan optimal":arvScore>=4?"Perlu penguatan kepatuhan":"Kepatuhan rendah"});
    const sexReady=hasValue(a.q08)&&(a.q08==="tidak_aktif"||hasValue(a.q09));
    const sexScore=sexReady?(a.q08==="tidak_aktif"?3:({selalu:3,sering:2,kadang:1,tidak_pernah:0}[a.q09]??null)):null;
    dimensions.push({id:"sexual",label:"Proteksi Kesehatan Seksual",score:sexScore,max:3,display:sexScore===null?"Belum lengkap":sexScore+" / 3",category:sexScore===null?"Belum lengkap":a.q08==="tidak_aktif"?"Tidak aktif secara seksual":({3:"Penggunaan kondom selalu",2:"Penggunaan kondom sering",1:"Penggunaan kondom kadang-kadang",0:"Penggunaan kondom tidak pernah"}[sexScore])});
    const stigmaValues=["q12","q13","q14","q15","q16","q17"].map(id=>a[id]);
    const stigmaReady=stigmaValues.every(v=>Number.isInteger(v)&&v>=1&&v<=4);
    const stigmaScore=stigmaReady?stigmaValues.slice(0,5).reduce((s,v)=>s+v,0)+(5-stigmaValues[5]):null;
    dimensions.push({id:"stigma",label:"Stigma Diri (Internalized)",score:stigmaScore,max:24,display:stigmaScore===null?"Belum lengkap":stigmaScore+" / 24",category:stigmaScore===null?"Belum lengkap":category(stigmaScore,[{min:18,label:"Stigma diri tinggi/serius"},{min:15,label:"Stigma diri cukup tinggi"},{min:10,label:"Stigma diri sedang"},{min:0,label:"Stigma diri rendah / penerimaan relatif baik"}])});
    const distressValues=["q19a","q19b","q19c","q19d","q19e"].map(id=>a[id]);
    const distressReady=distressValues.every(v=>Number.isInteger(v)&&v>=0&&v<=3);
    const distressScore=distressReady?distressValues.reduce((s,v)=>s+v,0):null;
    dimensions.push({id:"distress",label:"Distres Psikologis (2 Minggu)",score:distressScore,max:15,display:distressScore===null?"Belum lengkap":distressScore+" / 15",category:distressScore===null?"Belum lengkap":category(distressScore,[{min:11,label:"Distres berat"},{min:7,label:"Distres sedang"},{min:4,label:"Distres ringan"},{min:0,label:"Distres minimal/stabil"}])});
    const flags=[];
    if(Number.isInteger(a.q19e)&&a.q19e>=1) flags.push({id:"suicide_risk_protocol",severity:a.q19e>=2?"CRITICAL":"HIGH",title:"Respons terkait pikiran mengakhiri hidup / menyakiti diri",message:"Respons q19e positif. Lakukan asesmen keselamatan langsung, klarifikasi kondisi saat ini, dan susun tindak lanjut sesuai protokol."});
    if(a.q04==="putus_obat"||a.q04==="belum_mulai") flags.push({id:"arv_pdp_referral",severity:"HIGH",title:"Tindak lanjut terapi ARV",message:"Status putus obat atau belum memulai ARV perlu diklarifikasi dan dikoordinasikan dengan layanan PDP sesuai kebutuhan klien."});
    if(a.q11==="belum_diperiksa") flags.push({id:"sti_medical_consult",severity:"MODERATE",title:"Pemeriksaan gejala IMS",message:"Klien melaporkan gejala IMS yang belum diperiksa; anjurkan konsultasi medis."});
    const totalReady=stigmaScore!==null&&distressScore!==null;
    const totalScore=totalReady?Math.max(0,stigmaScore-6)+distressScore:null;
    return {instrument:"K1",title:DEFINITIONS.K1.title,answeredCount:answered,totalItems:21,complete:answered===21,dimensions,total:{score:totalScore,max:33,display:totalScore===null?"Belum lengkap":totalScore+" / 33",category:totalScore===null?"Belum lengkap":totalScore>=22?"Kerentanan tinggi":totalScore>=12?"Kerentanan sedang":"Kerentanan rendah"},flags,safetyStatus:!Number.isInteger(a.q19e)?"belum_dijawab":a.q19e>=1?"perlu_tinjauan_langsung":"tidak_ada_pemicu_dari_item_ini"};
  }
  function scoreK2(a) {
    const answered=answeredCount("K2",a);
    const groups=[
      {id:"knowledge",label:"Pengetahuan HIV",items:K2.slice(0,6)},
      {id:"arv",label:"Literasi ARV",items:K2.slice(6,12)},
      {id:"stigma",label:"Stigma terhadap ODHIV",items:K2.slice(12,18)},
      {id:"lgbtq",label:"Sikap terhadap LGBTQ+",items:K2.slice(18,24)}
    ];
    const dimensions=groups.map(group=>{
      const values=group.items.map(item=>a[item.id]);
      const ready=values.every(v=>Number.isInteger(v)&&v>=1&&v<=4);
      const sum=ready?group.items.reduce((total,item)=>total+(item.reverse?5-a[item.id]:a[item.id]),0):null;
      return {id:group.id,label:group.label,score:sum,max:24,display:sum===null?"Belum lengkap":sum+" / 24",category:sum===null?"Belum lengkap":sum>=19?"Tinggi / lebih mendukung":sum>=13?"Sedang / ambivalen":"Rendah / perlu klarifikasi"};
    });
    const totalReady=dimensions.every(d=>d.score!==null);
    const totalScore=totalReady?dimensions.reduce((s,d)=>s+d.score,0):null;
    return {instrument:"K2",title:DEFINITIONS.K2.title,answeredCount:answered,totalItems:24,complete:answered===24,dimensions,total:{score:totalScore,max:96,display:totalScore===null?"Belum lengkap":totalScore+" / 96",category:totalScore===null?"Belum lengkap":totalScore>=73?"Pengetahuan/literasi tinggi dan sikap lebih mendukung":totalScore>=49?"Sedang":"Rendah; perlu klarifikasi pemahaman dan sikap"},flags:[],safetyStatus:"tidak_ada_item_keselamatan_khusus"};
  }
  function score(instrument,answers) {
    if(!DEFINITIONS[instrument])throw new Error("Instrumen HIV/psikososial tidak dikenal.");
    return instrument==="K1"?scoreK1(answers||{}):scoreK2(answers||{});
  }
  function buildSections(instrument,answers,clientId,scoring) {
    const s=scoring||score(instrument,answers||{}),a=answers||{};
    const section={};
    section.hasilSkoring=instrument==="K1"
      ? "ID Klien: "+clientId+". Instrumen: "+s.title+". Jawaban terisi: "+s.answeredCount+"/21. "+s.dimensions.map(d=>d.label+": "+d.display+" ("+d.category+").").join(" ")+" Skor total kerentanan: "+s.total.display+" ("+s.total.category+")."
      : "ID Klien: "+clientId+". Instrumen: "+s.title+". Jawaban terisi: "+s.answeredCount+"/24. "+s.dimensions.map(d=>d.label+": "+d.display+" ("+d.category+").").join(" ")+" Skor total: "+s.total.display+" ("+s.total.category+").";
    section.interpretasiNorma=instrument==="K1"
      ? "Stigma diri diinterpretasikan terhadap batas operasional dokumen: skor ≥15 menunjukkan stigma diri cukup tinggi; skor ≥18 menunjukkan tingkat tinggi/serius. Distres psikologis: 0–3 minimal, 4–6 ringan, 7–10 sedang, dan 11–15 berat. Total kerentanan dihitung dari (skor stigma diri − 6, minimum 0) + distres psikologis; ≥22 tinggi, 12–21 sedang, dan <12 rendah. "+(s.answeredCount===21?"Interpretasi tetap merupakan panduan deskriptif dan harus diperiksa bersama konteks klinis.":"Respons belum lengkap; kategori yang membutuhkan butir belum terjawab tidak diberikan dan tidak boleh ditafsirkan sebagai ketiadaan gejala atau risiko.")
      : "Total 24–96: ≥73 tinggi, 49–72 sedang, dan ≤48 rendah menurut batas operasional dokumen. Setiap dimensi memiliki rentang 6–24; skor ≥19 tinggi, 13–18 sedang, dan ≤12 rendah. Butir genap diberi reverse scoring (5 − skor mentah). "+(s.answeredCount===24?"Interpretasi bersifat deskriptif dan bukan ukuran diagnosis.":"Pengisian belum lengkap; kategori total/dimensi yang tidak lengkap tidak dihitung dan tidak boleh diperlakukan sebagai kesimpulan.");
    section.validitasProtokol=instrument==="K1"
      ? "Protokol terdiri dari 21 item. Jawaban terisi "+s.answeredCount+"/21. Periksa kelengkapan serta konsistensi laporan kepatuhan ARV (q04–q05) dengan riwayat Viral Load (q07). q17 dibalik skornya. Subskala q12–q17 dan q19a–q19e dapat dievaluasi reliabilitas internalnya setelah data memadai. Skor ini tidak otomatis menentukan validitas respons."
      : "Protokol terdiri dari 24 butir skala Likert 4 poin. Jawaban terisi "+s.answeredCount+"/24. Evaluasi pola item favorable (ganjil) dan unfavorable (genap); butir genap dibalik skornya. Cronbach's Alpha dan corrected item-total correlation (r_it) perlu dihitung dari sampel yang memadai; data satu orang tidak cukup untuk menetapkan reliabilitas instrumen.";
    section.validitasSilang=instrument==="K1"
      ? "Triangulasikan hambatan minum ARV, riwayat Viral Load, stigma internal, dukungan pasangan/keluarga/KDS, serta distres dua minggu terakhir. Klarifikasi kesesuaian dan perbedaan melalui wawancara; jangan menyimpulkan hubungan sebab-akibat dari skor saja."
      : "Analisis hubungan antara pemahaman faktual tentang HIV/IMS dan ARV/U=U dengan stigma sosial terhadap ODHIV serta sikap penerimaan terhadap LGBTQ+. Perbedaan antar-dimensi merupakan bahan klarifikasi, bukan bukti prasangka atau karakteristik tetap responden.";
    section.formulasiKasus=instrument==="K1"
      ? "Draf hipotesis kerja: penyesuaian psikososial setelah diagnosis HIV dapat dipengaruhi oleh internalisasi stigma, kekhawatiran terhadap penolakan sosial, hambatan menjalani ARV, dan ketersediaan dukungan. Formulasi final harus didasarkan pada wawancara, observasi, konteks, faktor protektif, dan preferensi klien; jangan menyimpulkan diagnosis dari kuesioner."
      : "Draf interpretasi deskriptif: profil respons dapat menggambarkan keterkaitan antara pemahaman jalur penularan HIV/U=U dengan stigma sosial dan jarak interpersonal. Tinjau konteks sosial-budaya serta pengalaman responden sebelum menyusun formulasi; skor bukan diagnosis atau ukuran identitas.";
    if(instrument==="K1"){
      const follow=[];
      if(s.flags.some(f=>f.id==="suicide_risk_protocol"))follow.push("PRIORITAS KESELAMATAN: terdapat respons positif q19e. Lakukan asesmen langsung mengenai kondisi saat ini, ideasi, intensi, rencana, akses sarana, faktor protektif, dan kebutuhan perlindungan. Checklist keselamatan harus diisi berdasarkan tindakan yang benar-benar dilakukan.");
      else if(!Number.isInteger(a.q19e))follow.push("q19e belum dijawab. Status risiko belum dapat ditentukan dari item ini; jangan menganggapnya negatif. Klarifikasi secara langsung sesuai konteks.");
      if(s.flags.some(f=>f.id==="arv_pdp_referral"))follow.push("Koordinasikan tindak lanjut terapi ARV dengan layanan PDP dan dukungan sebaya (KDS) sesuai pilihan serta kebutuhan klien.");
      if(s.flags.some(f=>f.id==="sti_medical_consult"))follow.push("Sarankan pemeriksaan medis untuk gejala IMS yang belum diperiksa.");
      if(!s.flags.length)follow.push("Pertahankan dukungan yang tersedia, bahas strategi regulasi emosi dan penerimaan diri, serta lakukan pemantauan berkala bersama klien.");
      follow.push("Pilih tindak lanjut secara kolaboratif setelah wawancara dan pemeriksaan konteks. Skor dan flag adalah sinyal untuk ditinjau, bukan diagnosis atau penetapan tingkat risiko.");
      section.rencanaTindakLanjut=follow.join("\n");
    }else{
      section.rencanaTindakLanjut="Berikan psikoedukasi berbasis bukti mengenai jalur penularan HIV, pencegahan HIV/IMS, manfaat terapi ARV, prinsip U=U, serta pengurangan stigma terhadap ODHIV dan LGBTQ+. Klarifikasi pengetahuan yang keliru melalui diskusi nonmenghakimi dan tinjau perubahan pemahaman setelah edukasi. Hasil ini bukan diagnosis atau penilaian klinis individual.";
    }
    return section;
  }
  function optionLabel(question,value) {
    const option=(question.options||[]).find(item=>item[0]===String(value));
    return option?option[1]:String(value==null?"—":value);
  }
  global.HivPsychosocial={
    DEFINITIONS,QUESTIONS:{K1,K2},SCALE4,FREQ,score,buildSections,answeredCount,hasValue,optionLabel
  };
})(window);
