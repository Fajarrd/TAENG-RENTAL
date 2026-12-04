"use strict";
const U = "https://images.unsplash.com/";
const Q = "?crop=entropy&cs=srgb&fm=jpg&q=75&w=800";
const MOTOR_AWAL = [
  {id:"beat",   nama:"Honda Beat",      tipe:"matic", cc:110, harga:75000,  unit:4, foto:U+"photo-1554223789-df81106a45ed"+Q},
  {id:"scoopy", nama:"Honda Scoopy",    tipe:"matic", cc:110, harga:90000,  unit:3, foto:U+"photo-1503434396599-58ba8a18d932"+Q},
  {id:"vario",  nama:"Honda Vario 125", tipe:"matic", cc:125, harga:100000, unit:3, foto:U+"photo-1538895490524-0ded232a96d8"+Q},
  {id:"aerox",  nama:"Yamaha Aerox",    tipe:"matic", cc:155, harga:150000, unit:2, foto:U+"photo-1672439557541-c3e5c6d7be0f"+Q},
  {id:"nmax",   nama:"Yamaha NMAX",     tipe:"matic", cc:155, harga:175000, unit:2, foto:U+"photo-1723403067493-7b3d3b00e862"+Q},
  {id:"adv",    nama:"Honda ADV 160",   tipe:"matic", cc:160, harga:200000, unit:2, foto:U+"photo-1696765004857-bf3eb16223c8"+Q}
];
const NO_WA_UTAMA = "6282298752417";
const SETELAN_AWAL = {
  nama:"TAENG RENTAL MOTOR", wa:NO_WA_UTAMA, kota:"GOWA",
  alamat:"Jl. Contoh Raya No. 10, Makassar (ganti di panel admin)",
  jam:"Setiap hari, 07.00 – 21.00 WITA", helm:5000, antar:25000, d3:10, d7:20
};
const KEY = "taeng-rental-v2", SESI = "taeng-admin-sesi";
const TIPE = {semua:"Semua", matic:"Matic", bebek:"Bebek", sport:"Sport", trail:"Trail"};

const $ = id => document.getElementById(id);
const rp = n => "Rp" + Math.round(n || 0).toLocaleString("id-ID");
const el = (tag, cls, txt) => { const e = document.createElement(tag); if(cls) e.className = cls; if(txt != null) e.textContent = txt; return e; };
const hashPw = s => { let h = 2166136261; for(const c of "taeng:" + s){ h ^= c.charCodeAt(0); h = Math.imul(h, 16777619); } return (h >>> 0).toString(16); };

let state, dipilih = null, filterTipe = "semua";

function bawaan(){
  return {motor: MOTOR_AWAL.map(m => ({...m})), setelan: {...SETELAN_AWAL}, transaksi: [], urut: 0, pw: hashPw("admin123")};
}
function muat(){
  state = bawaan();
  try{
    const s = JSON.parse(localStorage.getItem(KEY));
    if(s && Array.isArray(s.motor) && Array.isArray(s.transaksi)) state = {...state, ...s, setelan: {...SETELAN_AWAL, ...s.setelan}};
  }catch(e){}
}
function simpan(){
  try{ localStorage.setItem(KEY, JSON.stringify(state)); }
  catch(e){ toast("Penyimpanan penuh. Gunakan URL foto, bukan unggahan besar."); }
}

/* Tanggal lokal (bukan UTC) */
const isoLokal = d => d.getFullYear() + "-" + String(d.getMonth()+1).padStart(2,"0") + "-" + String(d.getDate()).padStart(2,"0");
const hariIni = () => isoLokal(new Date());
const tambahHari = (iso, n) => { const d = new Date(iso + "T00:00:00"); d.setDate(d.getDate() + n); return isoLokal(d); };
const tglIndo = (iso, pendek) => new Date(iso + "T00:00:00").toLocaleDateString("id-ID", pendek ? {day:"numeric", month:"short"} : {day:"numeric", month:"long", year:"numeric"});

function periode(){
  const tgl = $("tgl").value || hariIni();
  const hari = Math.max(1, Math.min(30, parseInt($("hari").value) || 1));
  return {tgl, hari, kembali: tambahHari(tgl, hari)};
}
function tersedia(m, tgl, kembali, kecuali){
  const pakai = state.transaksi.filter(t => t.motorId === m.id && t.status === "aktif" && t.kode !== kecuali && t.tgl < kembali && tgl < t.kembali).length;
  return Math.max(0, m.unit - pakai);
}

/* ---------- Tampilan publik ---------- */
function terapkanInfo(){
  const s = state.setelan;
  const noWA = (s.wa && s.wa !== "6281234567890") ? s.wa : NO_WA_UTAMA;
  const nilai = {nama:s.nama, alamat:s.alamat, "alamat-singkat":s.kota, jam:s.jam, "wa-tampil":"+" + noWA,
    helm:rp(s.helm), antar:rp(s.antar), d3:s.d3 + "%", d7:s.d7 + "%"};
  document.querySelectorAll("[data-info]").forEach(e => { if(e.dataset.info in nilai) e.textContent = nilai[e.dataset.info]; });
  const wa = "https://wa.me/" + noWA + "?text=" + encodeURIComponent("Halo " + s.nama + ", saya mau tanya sewa motor.");
  $("wa-link").href = wa; $("wa-float").href = wa;
  $("maps-link").href = "https://www.google.com/maps/search/?api=1&query=" + encodeURIComponent(s.alamat);
  $("stat-motor").textContent = state.motor.length;
  document.title = s.nama + " — Sewa Motor Harian";
}

function gambarChips(){
  const w = $("chips"); w.textContent = "";
  const ada = new Set(state.motor.map(m => m.tipe));
  Object.keys(TIPE).filter(k => k === "semua" || ada.has(k)).forEach(k => {
    const b = el("button", "chip", TIPE[k]); b.type = "button";
    b.setAttribute("aria-pressed", filterTipe === k); b.dataset.testid = "filter-chip-" + k;
    b.setAttribute("data-testid", "filter-chip-" + k);
    b.onclick = () => { filterTipe = k; gambarChips(); gambarArmada(); };
    w.append(b);
  });
}

function gambarArmada(){
  const {tgl, hari, kembali} = periode();
  $("periode-info").textContent = "Ketersediaan " + tglIndo(tgl, true) + " – " + tglIndo(kembali, true) + " (" + hari + " hari)";
  const q = $("cari").value.trim().toLowerCase(), urut = $("urut").value, hanya = $("hanya-ada").checked;
  let list = state.motor.map(m => ({m, sisa: tersedia(m, tgl, kembali)}))
    .filter(x => (filterTipe === "semua" || x.m.tipe === filterTipe) && x.m.nama.toLowerCase().includes(q) && (!hanya || x.sisa > 0));
  const sorter = {murah:(a,b)=>a.m.harga-b.m.harga, mahal:(a,b)=>b.m.harga-a.m.harga, cc:(a,b)=>b.m.cc-a.m.cc, rekom:(a,b)=>(b.sisa>0)-(a.sisa>0)};
  list.sort(sorter[urut]);

  const wrap = $("armada"); wrap.textContent = "";
  if(!list.length){ wrap.append(el("p", "empty", "Tidak ada motor yang cocok. Coba ubah filter atau tanggal.")); return; }
  list.forEach(({m, sisa}, i) => {
    if(dipilih === m.id && sisa < 1) dipilih = null;
    const b = el("button", "bike"); b.type = "button"; b.disabled = sisa < 1;
    b.style.animationDelay = (i * 60) + "ms";
    b.setAttribute("aria-pressed", dipilih === m.id ? "true" : "false");
    b.setAttribute("data-testid", "motor-card-" + m.id);
    const fig = el("div", "bike-img");
    if(m.foto){ const img = el("img"); img.src = m.foto; img.alt = m.nama; img.loading = "lazy"; img.onerror = () => img.remove(); fig.append(img); }
    fig.append(el("span", "bike-type", TIPE[m.tipe] || m.tipe));
    const body = el("div", "bike-body");
    const top = el("div", "bike-top");
    top.append(el("span", "name", m.nama), el("span", "meta", m.cc + " cc"));
    const price = el("div", "price"); price.append(el("b", "", rp(m.harga)), el("span", "", " / hari"));
    const st = el("span", "stock" + (sisa < 1 ? " out" : sisa === 1 ? " low" : ""), sisa < 1 ? "Penuh di tanggal ini" : sisa === 1 ? "Sisa 1 unit!" : "Tersedia " + sisa + " dari " + m.unit + " unit");
    st.setAttribute("data-testid", "motor-stock-" + m.id);
    body.append(top, price, st, el("span", "pick", dipilih === m.id ? "Dipilih ✓" : "Pilih motor →"));
    b.append(fig, body);
    b.onclick = () => {
      dipilih = m.id; gambarArmada(); hitung();
      if(innerWidth < 980) $("form").scrollIntoView({behavior:"smooth", block:"start"});
    };
    wrap.append(b);
  });
}

function hitung(){
  const s = state.setelan, m = state.motor.find(x => x.id === dipilih);
  const {hari} = periode();
  const sewa = m ? m.harga * hari : 0;
  const persen = hari >= 7 ? s.d7 : hari >= 3 ? s.d3 : 0;
  const diskon = sewa * persen / 100;
  const nHelm = parseInt($("helm").value) || 0;
  const helm = m ? nHelm * s.helm * hari : 0;
  const antar = m && $("antar").checked ? s.antar : 0;
  const total = sewa - diskon + helm + antar;
  $("s-sewa").textContent = m ? rp(m.harga) + " × " + hari + " = " + rp(sewa) : rp(0);
  $("s-diskon-label").textContent = "Diskon" + (persen ? " " + persen + "%" : "");
  $("s-diskon").textContent = "-" + rp(diskon);
  $("s-helm").textContent = rp(helm);
  $("s-antar").textContent = rp(antar);
  $("s-total").textContent = rp(total);
  $("s-hint").textContent = !m ? "" : hari < 3 && s.d3 ? "Tambah " + (3 - hari) + " hari lagi untuk hemat " + s.d3 + "%." : hari < 7 && s.d7 > s.d3 ? "Sewa 7 hari untuk hemat " + s.d7 + "%." : "Kamu dapat diskon terbaik!";
  const p = $("pilihan"); p.textContent = "";
  if(m){
    p.classList.add("on");
    if(m.foto){ const i = el("img"); i.src = m.foto; i.alt = ""; p.append(i); }
    const t = el("div"); t.append(el("b", "", m.nama), el("span", "", rp(m.harga) + " / hari · " + m.cc + " cc"));
    p.append(t);
  } else { p.classList.remove("on"); p.textContent = "Belum ada motor dipilih. Klik salah satu motor di samping."; }
  return {m, hari, sewa, diskon, helm, antar, total, persen, nHelm};
}

function kirim(e){
  e.preventDefault();
  const h = hitung(), err = $("err");
  const nama = $("nama").value.trim(), hp = $("hp").value.replace(/[\s-]/g, ""), {tgl, kembali} = periode();
  const alamat = $("alamat").value.trim();
  const salah = !h.m ? "Pilih motor terlebih dahulu."
    : nama.length < 3 ? "Isi nama penyewa minimal 3 huruf."
    : !/^(08|\+628|628)\d{8,12}$/.test(hp) ? "Nomor HP harus diawali 08 / +628 dan berisi 10–14 angka."
    : !$("tgl").value || tgl < hariIni() ? "Pilih tanggal ambil hari ini atau setelahnya."
    : $("antar").checked && alamat.length < 5 ? "Isi alamat antar-jemput."
    : tersedia(h.m, tgl, kembali) < 1 ? "Motor ini sudah penuh di tanggal tersebut." : "";
  if(salah){ err.textContent = salah; err.classList.remove("shake"); void err.offsetWidth; err.classList.add("shake"); return; }
  err.textContent = "";

  state.urut += 1;
  const t = {
    kode: "TRX-" + String(state.urut).padStart(4, "0"), waktu: new Date().toISOString(),
    nama, hp, motorId: h.m.id, motor: h.m.nama, tgl, hari: h.hari, kembali,
    helm: h.nHelm, antar: $("antar").checked, alamat: $("antar").checked ? alamat : "",
    sewa: h.sewa, persen: h.persen, diskon: h.diskon, biayaHelm: h.helm, biayaAntar: h.antar, total: h.total, status: "aktif"
  };
  state.transaksi.unshift(t); simpan();
  $("form").reset(); dipilih = null;
  $("tgl").value = tgl; $("hari").value = h.hari; $("alamat-wrap").hidden = true;
  gambarArmada(); hitung(); tampilNota(t);
}

function pesanWA(t){
  const s = state.setelan;
  return ["Halo " + s.nama + ", saya mau konfirmasi pesanan sewa motor:", "",
    "Kode: " + t.kode, "Nama: " + t.nama, "No. HP: " + t.hp, "Motor: " + t.motor,
    "Ambil: " + tglIndo(t.tgl), "Kembali: " + tglIndo(t.kembali) + " (" + t.hari + " hari)",
    "Helm tambahan: " + t.helm, "Antar-jemput: " + (t.antar ? "Ya – " + t.alamat : "Tidak"),
    "Total: " + rp(t.total), "", "Terima kasih."].join("\n");
}

function tampilNota(t, dariAdmin){
  const d = $("nota"), s = state.setelan; d.textContent = "";
  const baris = (a, b, cls) => { const r = el("div", "ln" + (cls ? " " + cls : "")); r.append(el("span", "", a), el("span", "", b)); return r; };
  const hr = () => el("hr");
  const head = el("div", "nota-head");
  const h = el("h3", "", s.nama); h.id = "nota-judul";
  head.append(h, el("p", "", s.alamat), el("p", "", "WA +" + s.wa));
  const kode = el("div", "nota-kode", "NOTA " + t.kode); kode.setAttribute("data-testid", "receipt-code");
  d.append(head, kode, el("p", "nota-time", new Date(t.waktu).toLocaleString("id-ID")), hr(),
    baris("Penyewa", t.nama), baris("No. HP", t.hp), hr(),
    baris("Motor", t.motor), baris("Ambil", tglIndo(t.tgl)), baris("Kembali", tglIndo(t.kembali)), baris("Lama", t.hari + " hari"), hr(),
    baris("Sewa", rp(t.sewa)), baris("Diskon" + (t.persen ? " " + t.persen + "%" : ""), "-" + rp(t.diskon)),
    baris("Helm +" + t.helm, rp(t.biayaHelm)), baris("Antar-jemput", rp(t.biayaAntar)));
  if(t.alamat) d.append(baris("Alamat", t.alamat, "small"));
  d.append(hr());
  const tot = baris("TOTAL", rp(t.total), "tot"); tot.setAttribute("data-testid", "receipt-total"); d.append(tot);
  d.append(el("p", "nota-note", "Bayar saat pengambilan. Bawa KTP asli & SIM C."));
  const a = el("div", "actions");
  const wa = el("a", "btn btn-accent btn-block", "Konfirmasi via WhatsApp");
  wa.href = "https://wa.me/" + s.wa + "?text=" + encodeURIComponent(pesanWA(t)); wa.target = "_blank"; wa.rel = "noopener";
  wa.setAttribute("data-testid", "receipt-whatsapp-btn");
  const p = el("button", "btn btn-line", "Cetak"); p.type = "button"; p.onclick = () => window.print(); p.setAttribute("data-testid", "receipt-print-btn");
  const x = el("button", "btn btn-dark", "Tutup"); x.type = "button"; x.onclick = () => d.close(); x.setAttribute("data-testid", "receipt-close-btn");
  if(!dariAdmin) a.append(wa);
  a.append(p, x); d.append(a);
  d.showModal();
}

/* ---------- Admin ---------- */
const masuk = () => sessionStorage.getItem(SESI) === state.pw;
function bukaAdmin(){
  $("admin").showModal();
  tampilAdmin();
}
function tampilAdmin(){
  const ok = masuk();
  $("admin-login").hidden = ok; $("admin-app").hidden = !ok;
  if(ok){ pilihTab(document.querySelector(".tab[aria-selected='true']")?.dataset.tab || "transaksi"); }
  else { $("pw").value = ""; $("login-err").textContent = ""; setTimeout(() => $("pw").focus(), 50); }
}
function pilihTab(nama){
  document.querySelectorAll(".tab").forEach(t => t.setAttribute("aria-selected", t.dataset.tab === nama));
  document.querySelectorAll(".panel").forEach(p => p.hidden = p.dataset.panel !== nama);
  if(nama === "transaksi") gambarRiwayat();
  if(nama === "motor") gambarMotorList();
  if(nama === "setelan") isiSetelan();
}

function gambarRiwayat(){
  const all = state.transaksi, aktif = all.filter(t => t.status === "aktif");
  const pend = all.filter(t => t.status !== "batal").reduce((a, t) => a + t.total, 0);
  const st = $("stats"); st.textContent = "";
  [["Total transaksi", all.length], ["Sedang disewa", aktif.length], ["Pendapatan", rp(pend)],
   ["Unit tersedia hari ini", state.motor.reduce((a, m) => a + tersedia(m, hariIni(), tambahHari(hariIni(), 1)), 0) + " / " + state.motor.reduce((a, m) => a + m.unit, 0)]]
    .forEach(([k, v]) => { const c = el("div", "stat"); c.append(el("span", "", k), el("b", "", v)); st.append(c); });

  const fs = $("f-status").value, q = $("f-cari").value.trim().toLowerCase();
  const list = all.filter(t => (!fs || t.status === fs) && (t.kode + " " + t.nama + " " + t.hp).toLowerCase().includes(q));
  const w = $("riwayat"); w.textContent = "";
  if(!list.length){ w.append(el("p", "empty", all.length ? "Tidak ada transaksi yang cocok." : "Belum ada transaksi.")); return; }
  const tb = el("table"), thead = el("thead"), hr = el("tr");
  ["Kode","Penyewa","Motor","Periode","Total","Status","Aksi"].forEach(h => hr.append(el("th", "", h)));
  thead.append(hr); tb.append(thead);
  const body = el("tbody");
  const label = {aktif:"Sedang disewa", selesai:"Sudah kembali", batal:"Dibatalkan"};
  list.forEach(t => {
    const tr = el("tr"); tr.setAttribute("data-testid", "trx-row-" + t.kode);
    const telat = t.status === "aktif" && t.kembali < hariIni();
    const pen = el("td"); pen.append(el("b", "", t.nama), el("small", "", t.hp));
    const per = el("td"); per.append(el("span", "", tglIndo(t.tgl, true) + " – " + tglIndo(t.kembali, true)), el("small", telat ? "late" : "", telat ? "Terlambat!" : t.hari + " hari"));
    tr.append(el("td", "mono", t.kode), pen, el("td", "", t.motor), per, el("td", "mono", rp(t.total)));
    const ts = el("td"); ts.append(el("span", "tag " + t.status, label[t.status])); tr.append(ts);
    const ta = el("td", "act");
    const tombol = (txt, cls, id, fn) => { const b = el("button", "btn btn-sm " + cls, txt); b.type = "button"; b.setAttribute("data-testid", id + "-" + t.kode); b.onclick = fn; ta.append(b); };
    tombol("Nota", "btn-line", "trx-receipt-btn", () => tampilNota(t, true));
    if(t.status === "aktif"){
      tombol("Kembali", "btn-dark", "trx-return-btn", () => ubahStatus(t, "selesai"));
      tombol("Batal", "btn-line", "trx-cancel-btn", () => confirm("Batalkan " + t.kode + "?") && ubahStatus(t, "batal"));
    } else {
      tombol("Hapus", "btn-ghost-bad", "trx-delete-btn", () => {
        if(!confirm("Hapus " + t.kode + " permanen?")) return;
        state.transaksi = state.transaksi.filter(x => x !== t); simpan(); gambarRiwayat();
      });
    }
    tr.append(ta); body.append(tr);
  });
  tb.append(body); w.append(tb);
}
function ubahStatus(t, s){ t.status = s; simpan(); gambarRiwayat(); gambarArmada(); toast(t.kode + " ditandai " + (s === "selesai" ? "sudah kembali" : "dibatalkan")); }

function eksporCSV(){
  const kol = ["kode","waktu","nama","hp","motor","tgl","kembali","hari","helm","antar","alamat","sewa","diskon","biayaHelm","biayaAntar","total","status"];
  const esc = v => '"' + String(v ?? "").replace(/"/g, '""') + '"';
  const csv = [kol.join(",")].concat(state.transaksi.map(t => kol.map(k => esc(t[k])).join(","))).join("\n");
  const a = el("a"); a.href = URL.createObjectURL(new Blob(["\ufeff" + csv], {type:"text/csv"}));
  a.download = "transaksi-" + hariIni() + ".csv"; a.click(); URL.revokeObjectURL(a.href);
}

function gambarMotorList(){
  const w = $("motor-list"); w.textContent = "";
  if(!state.motor.length){ w.append(el("p", "empty", "Belum ada motor. Tambahkan lewat form di atas.")); return; }
  const tb = el("table"), hr = el("tr"), thead = el("thead");
  ["Foto","Nama","Tipe","CC","Harga/hari","Unit","Disewa sekarang","Aksi"].forEach(h => hr.append(el("th", "", h)));
  thead.append(hr); tb.append(thead);
  const body = el("tbody");
  state.motor.forEach(m => {
    const tr = el("tr"); tr.setAttribute("data-testid", "admin-motor-row-" + m.id);
    const f = el("td"); if(m.foto){ const i = el("img", "thumb"); i.src = m.foto; i.alt = ""; f.append(i); }
    const disewa = state.transaksi.filter(t => t.motorId === m.id && t.status === "aktif").length;
    tr.append(f, el("td", "", m.nama), el("td", "", TIPE[m.tipe] || m.tipe), el("td", "", m.cc), el("td", "mono", rp(m.harga)), el("td", "", m.unit), el("td", "", disewa));
    const ta = el("td", "act");
    const e = el("button", "btn btn-sm btn-line", "Edit"); e.type = "button"; e.setAttribute("data-testid", "admin-motor-edit-btn-" + m.id); e.onclick = () => isiMotorForm(m);
    const d = el("button", "btn btn-sm btn-ghost-bad", "Hapus"); d.type = "button"; d.setAttribute("data-testid", "admin-motor-delete-btn-" + m.id);
    d.onclick = () => {
      if(disewa) return toast("Tidak bisa dihapus: masih ada " + disewa + " transaksi aktif.");
      if(!confirm("Hapus " + m.nama + "?")) return;
      state.motor = state.motor.filter(x => x !== m); if(dipilih === m.id) dipilih = null;
      simpan(); gambarMotorList(); segarkanPublik();
    };
    ta.append(e, d); tr.append(ta); body.append(tr);
  });
  tb.append(body); w.append(tb);
}
let fotoUnggah = "";
function isiMotorForm(m){
  $("motor-form-judul").textContent = m ? "Edit: " + m.nama : "Tambah motor";
  $("m-id").value = m ? m.id : ""; $("m-nama").value = m ? m.nama : ""; $("m-tipe").value = m ? m.tipe : "matic";
  $("m-cc").value = m ? m.cc : ""; $("m-harga").value = m ? m.harga : ""; $("m-unit").value = m ? m.unit : "";
  $("m-foto").value = m && !m.foto.startsWith("data:") ? m.foto : ""; $("m-file").value = ""; fotoUnggah = m && m.foto.startsWith("data:") ? m.foto : "";
  $("m-err").textContent = "";
  if(m) $("motor-form").scrollIntoView({behavior:"smooth"});
}
function simpanMotor(e){
  e.preventDefault();
  const id = $("m-id").value, nama = $("m-nama").value.trim();
  const cc = parseInt($("m-cc").value), harga = parseInt($("m-harga").value), unit = parseInt($("m-unit").value);
  const salah = nama.length < 2 ? "Nama motor wajib diisi." : !(cc > 0) ? "CC harus angka." : !(harga > 0) ? "Harga harus lebih dari 0." : !(unit >= 0) ? "Jumlah unit tidak valid." : "";
  if(salah) return $("m-err").textContent = salah;
  const data = {nama, tipe: $("m-tipe").value, cc, harga, unit, foto: $("m-foto").value.trim() || fotoUnggah};
  if(id){ Object.assign(state.motor.find(m => m.id === id), data); }
  else { state.motor.push({id: "m" + Date.now().toString(36), ...data}); }
  simpan(); isiMotorForm(null); gambarMotorList(); segarkanPublik();
  toast("Motor " + nama + " disimpan.");
}
function kecilkanFoto(file){
  const r = new FileReader();
  r.onload = () => {
    const img = new Image();
    img.onload = () => {
      const s = Math.min(1, 640 / img.width), c = document.createElement("canvas");
      c.width = img.width * s; c.height = img.height * s;
      c.getContext("2d").drawImage(img, 0, 0, c.width, c.height);
      fotoUnggah = c.toDataURL("image/jpeg", 0.7); $("m-foto").value = "";
      toast("Foto siap. Klik Simpan motor.");
    };
    img.src = r.result;
  };
  r.readAsDataURL(file);
}

function isiSetelan(){
  const s = state.setelan;
  ["nama","wa","alamat","kota","jam","helm","antar","d3","d7"].forEach(k => $("st-" + k).value = s[k]);
  $("st-ok").textContent = ""; $("pw-err").textContent = "";
}
function simpanSetelan(e){
  e.preventDefault();
  const v = k => $("st-" + k).value.trim(), n = k => Math.max(0, parseInt($("st-" + k).value) || 0);
  let wa = v("wa").replace(/\D/g, ""); if(wa.startsWith("0")) wa = "62" + wa.slice(1);
  if(!/^62\d{8,13}$/.test(wa)){ $("st-ok").textContent = "Nomor WhatsApp tidak valid (contoh 6282298752421)."; return; }
  state.setelan = {nama: v("nama") || SETELAN_AWAL.nama, wa, alamat: v("alamat"), kota: v("kota"), jam: v("jam"),
    helm: n("helm"), antar: n("antar"), d3: Math.min(90, n("d3")), d7: Math.min(90, n("d7"))};
  simpan(); isiSetelan(); segarkanPublik(); $("st-ok").textContent = "Pengaturan tersimpan.";
}
function gantiSandi(e){
  e.preventDefault();
  const lama = $("pw-lama").value, baru = $("pw-baru").value, m = $("pw-err");
  if(hashPw(lama) !== state.pw) return m.textContent = "Sandi lama salah.";
  if(baru.length < 6) return m.textContent = "Sandi baru minimal 6 karakter.";
  state.pw = hashPw(baru); sessionStorage.setItem(SESI, state.pw); simpan();
  $("pw-lama").value = $("pw-baru").value = ""; m.textContent = "Sandi berhasil diganti.";
}

function segarkanPublik(){ terapkanInfo(); gambarChips(); gambarArmada(); hitung(); }

let toastT;
function toast(msg){ const t = $("toast"); t.textContent = msg; t.classList.add("show"); clearTimeout(toastT); toastT = setTimeout(() => t.classList.remove("show"), 2600); }

/* ---------- Mulai ---------- */
muat();
$("tahun").textContent = new Date().getFullYear();
$("tgl").value = $("q-tgl").value = hariIni();
$("tgl").min = $("q-tgl").min = hariIni();
segarkanPublik();

["tgl","hari"].forEach(id => $(id).addEventListener("input", () => { gambarArmada(); hitung(); }));
$("helm").addEventListener("input", hitung);
$("antar").addEventListener("change", () => { $("alamat-wrap").hidden = !$("antar").checked; hitung(); });
["cari","urut","hanya-ada"].forEach(id => $(id).addEventListener("input", gambarArmada));
$("form").addEventListener("submit", kirim);
$("quick").addEventListener("submit", e => {
  e.preventDefault();
  $("tgl").value = $("q-tgl").value || hariIni(); $("hari").value = $("q-hari").value;
  $("hanya-ada").checked = true; gambarArmada(); hitung();
  $("armada-sec").scrollIntoView({behavior:"smooth"});
});

$("buka-admin").onclick = bukaAdmin;
if(location.hash === "#admin") bukaAdmin();
window.addEventListener("hashchange", () => location.hash === "#admin" && bukaAdmin());
document.querySelectorAll("[data-close]").forEach(b => b.onclick = () => $("admin").close());
$("admin").addEventListener("close", () => { if(location.hash === "#admin") history.replaceState(null, "", location.pathname); });
$("login-form").addEventListener("submit", e => {
  e.preventDefault();
  if(hashPw($("pw").value) === state.pw){ sessionStorage.setItem(SESI, state.pw); tampilAdmin(); }
  else $("login-err").textContent = "Kata sandi salah.";
});
$("logout").onclick = () => { sessionStorage.removeItem(SESI); tampilAdmin(); };
document.querySelectorAll(".tab").forEach(t => t.onclick = () => pilihTab(t.dataset.tab));
$("f-status").addEventListener("input", gambarRiwayat);
$("f-cari").addEventListener("input", gambarRiwayat);
$("ekspor").onclick = eksporCSV;
$("motor-form").addEventListener("submit", simpanMotor);
$("m-batal").onclick = () => isiMotorForm(null);
$("m-file").addEventListener("change", e => e.target.files[0] && kecilkanFoto(e.target.files[0]));
$("set-form").addEventListener("submit", simpanSetelan);
$("pw-form").addEventListener("submit", gantiSandi);
$("reset-data").onclick = () => {
  if(!confirm("Yakin reset semua data? Tindakan ini tidak bisa dibatalkan.")) return;
  const pw = state.pw; state = bawaan(); state.pw = pw; dipilih = null; simpan(); segarkanPublik(); pilihTab("transaksi"); toast("Data direset.");
};

const nav = $("nav");
window.addEventListener("scroll", () => nav.classList.toggle("solid", scrollY > 40), {passive:true});