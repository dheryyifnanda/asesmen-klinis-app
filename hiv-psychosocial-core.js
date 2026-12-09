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
    {id:"q01",type:"single",section:"Profil Klinis",text:"1. Status HIV saat ini:",options:[["positif","Reaktif / Positif HIV"],["belum_tes","Belum pernah tes / Tidak mengetahui status"],["konfirmasi","Dalam proses konfirmasi hasil tes"]]},
    {id:"q02",type:"single",section:"Profil Klinis",text:"2. Kapan pertama kali Anda mengetahui status HIV Anda?",options:[["kurang_6_bulan","Kurang dari 6 bulan yang lalu"],["6_12_bulan","6 bulan - 1 tahun yang lalu"],["1_3_tahun","1 - 3 tahun yang lalu"],["lebih_3_tahun","Lebih dari 3 tahun yang lalu"]]},
    {id:"q03",type:"multi",section:"Profil Klinis",text:"3. Kluster populasi kunci / riwayat faktor risiko yang paling menggambarkan diri Anda (boleh lebih dari satu):",options:[["lsl","LSL (Lelaki Seks dengan Lelaki)"],["pekerja_seks","Pekerja Seks (WTS / WPS / Pria Pekerja Seks)"],["penasun","Penasun (Pengguna NAPZA Suntik)"],["irt","IRT (Ibu Rumah Tangga / Tertular pasangan tetap)"],["transgender","Waria / Transgender"],["pasangan_risti","Pelanggan Pekerja Seks / Pasangan Risti"]]},
    {id:"q04",type:"single",section:"Kepatuhan Terapi ARV",text:"4. Apakah Anda sedang menjalani terapi Antiretroviral (ARV) saat ini?",options:[["rutin","Ya, rutin setiap hari"],["tidak_teratur","Ya, namun sering terlewat / tidak teratur"],["putus_obat","Pernah menjalani, namun saat ini putus obat (LTFU)"],["belum_mulai","Belum memulai terapi ARV"]]},
    {id:"q05",type:"single",section:"Kepatuhan Terapi ARV",text:"5. Dalam 30 hari terakhir, berapa kali Anda melewatkan jadwal minum obat ARV?",options:[["0","Tidak pernah (0 kali)"],["1_2","1 - 2 kali"],["3_5","3 - 5 kali"],["lebih_5","Lebih dari 5 kali"]]},
    {id:"q06",type:"multi",section:"Kepatuhan Terapi ARV",text:"6. Hambatan utama dalam menjalani pengobatan ARV (boleh lebih dari satu):",options:[["lupa","Lupa jadwal minum obat"],["efek_samping","Efek samping obat (mual, pusing, mimpi buruk)"],["takut_diketahui","Takut diketahui keluarga, pasangan, atau rekan kerja"],["jenuh","Jenuh minum obat seumur hidup (treatment fatigue)"],["akses","Kendala akses / transportasi ke layanan kesehatan"],["tidak_ada","Tidak ada hambatan berarti"]]},
    {id:"q07",type:"single",section:"Kepatuhan Terapi ARV",text:"7. Kapan terakhir kali Anda melakukan pemeriksaan Viral Load (VL)?",options:[["tersupresi","Dalam 6 bulan terakhir (Hasil: Tersupresi / Tidak Terdeteksi)"],["terdeteksi","Dalam 6 bulan terakhir (Hasil: Masih Terdeteksi)"],["lebih_1_tahun","Lebih dari 1 tahun yang lalu"],["belum_pernah","Belum pernah sama sekali"]]},
    {id:"q08",type:"single",section:"Proteksi Kesehatan Seksual",text:"8. Status aktivitas seksual dalam 6 bulan terakhir:",options:[["aktif_satu","Aktif secara seksual dengan 1 pasangan tetap"],["aktif_multi","Aktif secara seksual dengan lebih dari 1 pasangan"],["tidak_aktif","Tidak aktif secara seksual"]]},
    {id:"q09",type:"single",section:"Proteksi Kesehatan Seksual",text:"9. Seberapa sering menggunakan kondom saat berhubungan seksual dalam 6 bulan terakhir?",options:[["selalu","Selalu (100% setiap kali berhubungan)"],["sering","Sering (lebih dari separuh waktu)"],["kadang","Kadang-kadang"],["tidak_pernah","Tidak pernah"]]},
    {id:"q10",type:"single",section:"Proteksi Kesehatan Seksual",text:"10. Apakah pasangan seksual utama Anda mengetahui status HIV Anda?",options:[["sudah_diberitahu","Ya, sudah terbuka (disclosure)"],["belum_takut","Belum, karena takut ditolak / mendapat kekerasan"],["tidak_relevan","Tidak relevan / tidak memiliki pasangan"]]},
    {id:"q11",type:"single",section:"Proteksi Kesehatan Seksual",text:"11. Pernah mengalami gejala Infeksi Menular Seksual (IMS) lain dalam 6 bulan terakhir?",options:[["tidak","Tidak pernah"],["sudah_diobati","Ya, dan sudah diobati"],["belum_diperiksa","Ya, namun belum diperiksakan ke dokter"]]},
    {id:"q12",type:"likert",section:"Stigma Diri (Internalized Stigma)",text:"12. Saya merasa kotor, rusak, atau tidak berharga sejak mengetahui diri saya terinfeksi HIV.",options:SCALE4},
    {id:"q13",type:"likert",section:"Stigma Diri (Internalized Stigma)",text:"13. Saya sering menyalahkan diri sendiri dan merasa kondisi ini adalah hukuman atas masa lalu saya.",options:SCALE4},
    {id:"q14",type:"likert",section:"Stigma Diri (Internalized Stigma)",text:"14. Saya merasa malu dengan status HIV saya sehingga berusaha keras menyembunyikannya dari siapa pun.",options:SCALE4},
    {id:"q15",type:"likert",section:"Stigma Diri (Internalized Stigma)",text:"15. Saya merasa tidak lagi pantas untuk dicintai, menjalin hubungan romantis, atau membangun keluarga.",options:SCALE4},
    {id:"q16",type:"likert",section:"Stigma Diri (Internalized Stigma)",text:"16. Saya sengaja menarik diri dari pergaulan sosial karena takut ditolak jika orang lain tahu status saya.",options:SCALE4},
    {id:"q17",type:"likert",section:"Stigma Diri (Internalized Stigma)",text:"17. Meskipun hidup dengan HIV, saya tetap memandang diri saya berharga dan berhak menjalani hidup yang bermakna.",options:SCALE4,reverse:true},
    {id:"q18",type:"multi",section:"Respons Psikologis",text:"Apa reaksi emosional utama Anda pada 1–3 bulan pertama setelah mengetahui status HIV? (Dapat memilih lebih dari satu.)",options:[["syok","Syok, tidak percaya, atau menyangkal hasil tes"],["sedih","Kesedihan mendalam / menangis terus-menerus"],["takut","Ketakutan atau kecemasan berlebih akan kematian"],["marah","Kemarahan pada diri sendiri, pasangan, atau keadaan"],["mati_rasa","Merasa hampa / mati rasa secara emosional"],["menerima","Cukup tenang dan mampu menerima secara bertahap"]]},
    {id:"q19",type:"frequency-grid",section:"Distres Psikologis (2 Minggu Terakhir)",text:"19. (2 minggu terakhir) Seberapa sering Anda mengalami hal-hal berikut?",rows:[
      ["q19a","Merasa murung, putus asa, atau kehilangan minat beraktivitas."],
      ["q19b","Merasa cemas berlebihan, gelisah, atau sulit mengendalikan khawatir."],
      ["q19c","Mengalami gangguan tidur (sulit tidur, sering terbangun, mimpi buruk)."],
      ["q19d","Merasa lelah secara mental, sulit berkonsentrasi, atau mudah tersinggung."],
      ["q19e","Muncul pikiran lebih baik mengakhiri hidup atau menyakiti diri sendiri."]
    ],options:FREQ},
    {id:"q20",type:"single",section:"Penerimaan Diri",text:"20. Bagaimana penerimaan diri (self-acceptance) Anda saat ini dibandingkan saat awal diagnosis?",options:[["menerima","Sudah berdamai dan menerima sepenuhnya sebagai kondisi kronis"],["mulai_menerima","Mulai menerima, namun sesekali masih muncul rasa tertekan"],["sulit_menerima","Masih sangat sulit menerima dan sering merasa terbebani"],["menghindar","Menolak memikirkan status HIV (avoidance)"]]},
    {id:"q21",type:"multi",section:"Dukungan Psikososial",text:"21. Sumber dukungan psikososial utama Anda saat ini (boleh lebih dari satu):",options:[["pasangan","Pasangan"],["keluarga","Keluarga inti"],["teman","Sahabat / teman dekat"],["kds","Kelompok dukungan sebaya (KDS) / komunitas ODHIV"],["profesional","Tenaga kesehatan / konselor / psikolog"],["tidak_ada","Tidak ada satu pun (menghadapi sendirian)"]]}
  ];

  const K2_TEXT = [
    "HIV menyerang sistem kekebalan tubuh manusia secara bertahap dan berbeda dari AIDS yang merupakan tahap lanjut dari infeksi tersebut.",
    "HIV dapat menular melalui keringat, air liur saat berbicara, penggunaan toilet bersama, atau gigitan nyamuk.",
    "Penggunaan kondom secara konsisten dan benar saat berhubungan seksual efektif menurunkan risiko penularan HIV.",
    "Seseorang yang terlihat sehat secara fisik dan bugar dipastikan bebas dari infeksi virus HIV.",
    "Berbagi jarum suntik secara bergantian merupakan salah satu jalur utama penularan HIV melalui darah.",
    "Berpelukan, berjabat tangan, atau berbagi peralatan makan dengan Orang dengan HIV (ODHIV) berisiko tinggi menularkan virus.",
    "Terapi obat Antiretroviral (ARV) mampu menekan jumlah virus HIV di dalam tubuh sehingga ODHIV dapat hidup sehat dan produktif.",
    "Apabila kondisi tubuh sudah terasa sehat, ODHIV sebaiknya menghentikan konsumsi obat ARV agar tidak ketergantungan.",
    "ODHIV yang patuh minum ARV hingga jumlah virusnya tidak terdeteksi (Undetectable) tidak akan menularkan HIV secara seksual (U=U).",
    "Obat-obatan herbal atau pengobatan alternatif dapat menggantikan fungsi obat ARV untuk menyembuhkan infeksi HIV secara total.",
    "Ibu hamil dengan status HIV positif yang rutin mengonsumsi ARV memiliki peluang besar untuk melahirkan bayi yang negatif HIV.",
    "Mengonsumsi obat ARV justru mempercepat kerusakan organ tubuh sehingga tidak layak diberikan dalam jangka panjang.",
    "ODHIV berhak memperoleh pelayanan kesehatan, pendidikan, dan kesempatan kerja yang setara tanpa diskriminasi.",
    "Seseorang yang tertular HIV pada dasarnya sedang menerima hukuman atas perilaku moralnya yang menyimpang.",
    "Saya bersedia tetap berteman, berinteraksi, atau bekerja dalam satu tim dengan rekan kerja yang berstatus HIV positif.",
    "Keluarga yang memiliki anggota terinfeksi HIV sebaiknya membatasi interaksi sosialnya agar tidak mencoreng nama baik keluarga.",
    "Dukungan emosional dari keluarga dan lingkungan sekitar sangat membantu keberhasilan pengobatan ODHIV.",
    "Saya merasa tidak nyaman dan cenderung menghindari kontak sosial jika mengetahui tetangga sekitar saya mengidap HIV.",
    "Individu dari komunitas LGBTQ+ tetap berhak diperlakukan secara manusiawi, hormat, dan bebas dari kekerasan maupun perundungan.",
    "Komunitas LGBTQ+ adalah pihak utama yang harus disalahkan atas meningkatnya kasus penularan HIV di masyarakat.",
    "Layanan konseling dan edukasi kesehatan seksual seharusnya terbuka dan ramah bagi komunitas LGBTQ+ tanpa penghakiman.",
    "Saya merasa canggung, tidak nyaman, atau cenderung menjaga jarak ketika berada di dekat orang yang termasuk kelompok LGBTQ+.",
    "Orientasi seksual atau identitas gender seseorang tidak menghapus hak dasarnya untuk mendapatkan perlindungan hukum dan layanan publik.",
    "Penolakan dan pengucilan sosial terhadap komunitas LGBTQ+ merupakan tindakan yang wajar demi menjaga ketertiban masyarakat."
  ];
  const K2 = K2_TEXT.map((text,index)=>({
    id:"k2_"+String(index+1).padStart(2,"0"),
    no:index+1,
    type:"likert",
    section:index<6?"Pengetahuan Dasar HIV":index<12?"Literasi Pengobatan ARV":index<18?"Stigma Sosial terhadap ODHIV":"Sikap terhadap Komunitas LGBTQ+",
    text,
    options:SCALE4,
    reverse:(index+1)%2===0
  }));

  const DEFINITIONS = {
    K1:{code:"K1",title:"Asesmen Klinis & Psikososial ODHIV",shortTitle:"ODHIV • 21 item",description:"Profil klinis, kepatuhan ARV, proteksi seksual, stigma diri, distres psikologis, dan dukungan sosial.",questions:K1},
    K2:{code:"K2",title:"Pengetahuan HIV, Literasi ARV, Stigma Sosial, & Sikap terhadap Komunitas LGBTQ+",shortTitle:"Masyarakat • 24 butir",description:"Pengetahuan dasar HIV, literasi pengobatan ARV, stigma sosial terhadap ODHIV, dan sikap terhadap komunitas LGBTQ+.",questions:K2}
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
    const q19=a.q19&&typeof a.q19==="object"?a.q19:{};
    const distressValues=["q19a","q19b","q19c","q19d","q19e"].map(id=>q19[id]);
    const distressReady=distressValues.every(v=>Number.isInteger(v)&&v>=0&&v<=3);
    const distressScore=distressReady?distressValues.reduce((s,v)=>s+v,0):null;
    dimensions.push({id:"distress",label:"Distres Psikologis (2 Minggu)",score:distressScore,max:15,display:distressScore===null?"Belum lengkap":distressScore+" / 15",category:distressScore===null?"Belum lengkap":category(distressScore,[{min:11,label:"Distres berat"},{min:7,label:"Distres sedang"},{min:4,label:"Distres ringan"},{min:0,label:"Distres minimal/stabil"}])});
    const flags=[];
    const q19e=q19.q19e;
    if(Number.isInteger(q19e)&&q19e>=1) flags.push({id:"suicide_risk_protocol",severity:q19e>=2?"CRITICAL":"HIGH",title:"Respons terkait pikiran mengakhiri hidup / menyakiti diri",message:"Respons q19e positif. Lakukan asesmen keselamatan langsung, klarifikasi kondisi saat ini, dan susun tindak lanjut sesuai protokol."});
    if(a.q04==="putus_obat"||a.q04==="belum_mulai") flags.push({id:"arv_pdp_referral",severity:"HIGH",title:"Tindak lanjut terapi ARV",message:"Status putus obat atau belum memulai ARV perlu diklarifikasi dan dikoordinasikan dengan layanan PDP sesuai kebutuhan klien."});
    if(a.q11==="belum_diperiksa") flags.push({id:"sti_medical_consult",severity:"MODERATE",title:"Pemeriksaan gejala IMS",message:"Klien melaporkan gejala IMS yang belum diperiksa; anjurkan konsultasi medis."});
    const totalReady=stigmaScore!==null&&distressScore!==null;
    const totalScore=totalReady?Math.max(0,stigmaScore-6)+distressScore:null;
    return {instrument:"K1",title:DEFINITIONS.K1.title,answeredCount:answered,totalItems:21,complete:answered===21,dimensions,total:{score:totalScore,max:33,display:totalScore===null?"Belum lengkap":totalScore+" / 33",category:totalScore===null?"Belum lengkap":totalScore>=22?"Kerentanan tinggi":totalScore>=12?"Kerentanan sedang":"Kerentanan rendah"},flags,safetyStatus:!Number.isInteger(q19e)?"belum_dijawab":q19e>=1?"perlu_tinjauan_langsung":"tidak_ada_pemicu_dari_item_ini"};
  }
  function scoreK2(a) {
    const answered=answeredCount("K2",a);
    const groups=[
      {id:"knowledge",label:"Pengetahuan Dasar HIV",items:K2.slice(0,6)},
      {id:"arv",label:"Literasi Pengobatan ARV",items:K2.slice(6,12)},
      {id:"stigma",label:"Stigma Sosial terhadap ODHIV",items:K2.slice(12,18)},
      {id:"lgbtq",label:"Sikap terhadap Komunitas LGBTQ+",items:K2.slice(18,24)}
    ];
    const dimensions=groups.map(group=>{
      const values=group.items.map(item=>a[item.id]);
      const ready=values.every(v=>Number.isInteger(v)&&v>=1&&v<=4);
      const sum=ready?group.items.reduce((total,item)=>total+(item.reverse?5-a[item.id]:a[item.id]),0):null;
      return {id:group.id,label:group.label,score:sum,max:24,display:sum===null?"Belum lengkap":sum+" / 24",category:sum===null?"Belum lengkap":sum>=19?"Tinggi (Literasi & Penerimaan Baik)":sum>=13?"Sedang (Cukup / Ambivalen)":"Rendah (Miskonsepsi / Stigma Tinggi)"};
    });
    const totalReady=dimensions.every(d=>d.score!==null);
    const totalScore=totalReady?dimensions.reduce((s,d)=>s+d.score,0):null;
    return {instrument:"K2",title:DEFINITIONS.K2.title,answeredCount:answered,totalItems:24,complete:answered===24,dimensions,total:{score:totalScore,max:96,display:totalScore===null?"Belum lengkap":totalScore+" / 96",category:totalScore===null?"Belum lengkap":totalScore>=73?"Tinggi (Literasi Baik & Stigma Rendah)":totalScore>=49?"Sedang":"Rendah (Stigma Tinggi)"},flags:[],safetyStatus:"tidak_ada_item_keselamatan_khusus"};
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
      else if(!Number.isInteger(a.q19&&a.q19.q19e))follow.push("q19e belum dijawab. Status risiko belum dapat ditentukan dari item ini; jangan menganggapnya negatif. Klarifikasi secara langsung sesuai konteks.");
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
