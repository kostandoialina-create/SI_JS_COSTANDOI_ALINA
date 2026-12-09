/* EventPlanner – evenimente, invitați, locații, meniu, buget, program */

/* ===== 1. CONSTANTE, VARIABILE GLOBALE, EXPRESII REGULATE ===== */
const CHEIE = "eventPlannerDate";
const MS_ZI = 1000 * 60 * 60 * 24;
const ZILE = ["duminică", "luni", "marți", "miercuri", "joi", "vineri", "sâmbătă"];
const TIPURI = ["Nuntă", "Botez", "Zi de naștere", "Petrecere privată", "Altele"];
const CAT_MENIU = ["Aperitiv", "Fel principal", "Desert", "Băutură"];
const CAT_BUGET = ["Decor", "Muzică", "Foto și video", "Transport", "Altele"];
const STATUSURI = { asteptare: "În așteptare", confirmat: "Confirmat", refuzat: "Refuzat" };
const SECTIUNI = ["invitati", "locatii", "meniu", "buget", "program"];
const TEXT_IMPLICIT = "Treceți cursorul peste un invitat pentru detalii. Săgeți sus/jos = navigare, Enter = confirmare, Shift + Enter = refuz.";
const RE = {
  nume: /^[a-zA-ZăâîșțşţĂÂÎȘȚŞŢ\s-]{3,}$/,
  telefon: /^0\d{8}$/,
  email: /^[^\s@]+@[^\s@]+\.[^\s@]+$/,
  data: /^\d{2}\.\d{2}\.\d{4}$/,
  ora: /^([01]\d|2[0-3]):[0-5]\d$/,
  suma: /^\d+(\.\d{1,2})?$/
};

// Starea aplicației (variabilă globală)
let stare = { evenimente: [], locatii: [], idSelectat: null };

const $ = id => document.getElementById(id);   // selectare după id
const v = id => $(id).value;                   // valoarea unui câmp

/* ===== 2. FUNCȚII AJUTĂTOARE ===== */
function el(eticheta, clasa = "", text = "") {   // createElement
  const e = document.createElement(eticheta);
  if (clasa !== "") { e.className = clasa; }
  if (text !== "") { e.textContent = text; }
  return e;
}

function btn(text, clasa = "") {
  const b = el("button", "buton mic " + clasa, text);
  b.setAttribute("type", "button");
  return b;
}

function goleste(e) {                            // removeChild
  while (e.firstChild) { e.removeChild(e.firstChild); }
}

function golesteCampuri(form) {                  // getElementsByTagName
  for (const c of form.getElementsByTagName("input")) {
    if (c.type === "checkbox") { c.checked = false; } else { c.value = c.defaultValue; }
    c.classList.remove("invalid");
  }
}

const lei = n => Number(n).toFixed(2) + " lei";
const capitalizeaza = t => t.split(" ").map(c => c.charAt(0).toUpperCase() + c.slice(1)).join(" ");
const stat = (val, eticheta, clasa = "") =>
  `<div class="stat"><span class="valoare ${clasa}">${val}</span><span class="eticheta">${eticheta}</span></div>`;

function genereazaId(lista) {                    // do...while + Math
  let id;
  do { id = Math.floor(Math.random() * 900000) + 100000; } while (lista.some(x => x.id === id));
  return id;
}

function afiseazaMesaj(e, text, tip) { e.textContent = text; e.className = "mesaj-form " + (text ? tip : ""); }
function notaStare(e, text, tip) { e.textContent = text; e.className = "nota-stare" + (text ? " vizibila " + tip : ""); }

function notifica(text, tip) {                   // prepend + remove
  const n = el("div", "notificare " + tip, text);
  n.addEventListener("click", e => e.currentTarget.remove());
  $("notificari").prepend(n);
  setTimeout(() => n.remove(), 4000);
}

function linie(eticheta, valoare, clasa = "") {
  const d = el("div", "linie-sumar " + clasa);
  d.appendChild(el("span", "", eticheta));
  d.appendChild(el("strong", "", valoare));
  return d;
}

function clasaCategorie(c) {                     // switch
  switch (c) {
    case "Aperitiv": return "cat-aperitiv";
    case "Fel principal": return "cat-principal";
    case "Desert": return "cat-desert";
    case "Băutură": return "cat-bautura";
    default: return "";
  }
}

// Rând de listă: titlu, linii de informații și butoane/controale
function creeazaRand(id, titlu, linii, actiuni) {
  const rand = el("li", "rand");
  rand.setAttribute("data-id", id);
  const info = el("div", "info-rand");
  info.appendChild(typeof titlu === "string" ? el("strong", "", titlu) : titlu);
  for (const l of linii) { info.appendChild(typeof l === "string" ? el("span", "", l) : l); }
  rand.appendChild(info);
  for (const a of actiuni) { rand.appendChild(a); }
  return rand;
}

function afiseazaLista(ul, elemente, construieste, gol) {
  goleste(ul);
  if (elemente.length === 0) { ul.appendChild(el("li", "rand gol", gol)); }
  for (const x of elemente) { ul.appendChild(construieste(x)); }
}

function numaraRanduri(ul) {                     // childNodes + nodeType
  let n = 0;
  for (const nod of ul.childNodes) {
    if (nod.nodeType === Node.ELEMENT_NODE && !nod.classList.contains("gol")) { n++; }
  }
  return n;
}

/* ===== 3. DATE CALENDARISTICE (Date) ===== */
function parseazaData(text) {
  const c = text.trim();
  if (!RE.data.test(c)) { throw new Error("Data trebuie introdusă în formatul ZZ.LL.AAAA (ex: 15.10.2027)."); }
  const [zi, luna, an] = c.split(".").map(Number);
  const d = new Date(an, luna - 1, zi);
  if (d.getFullYear() !== an || d.getMonth() !== luna - 1 || d.getDate() !== zi) {
    throw new Error("Data introdusă nu există în calendar.");
  }
  return d;
}

function formateazaData(d) {
  return String(d.getDate()).padStart(2, "0") + "." + String(d.getMonth() + 1).padStart(2, "0") + "." + d.getFullYear();
}

function zileRamase(text) {
  const acum = new Date();
  const azi = new Date(acum.getFullYear(), acum.getMonth(), acum.getDate());
  return Math.round((parseazaData(text) - azi) / MS_ZI);
}

function textZile(text) {                        // try...catch
  try {
    const z = zileRamase(text);
    if (z > 1) { return "mai sunt " + z + " zile"; }
    else if (z === 1) { return "mâine"; }
    else if (z === 0) { return "astăzi"; }
    return "eveniment trecut";
  } catch (e) {
    return "dată invalidă";
  }
}

function momentEveniment(ev) {
  try { return parseazaData(ev.data).getTime(); } catch (e) { return 0; }
}

const minute = ora => Number(ora.split(":")[0]) * 60 + Number(ora.split(":")[1]);

/* ===== 4. DATE INIȚIALE ===== */
function dateInitiale() {
  return {
    locatii: [
      { id: 1, nume: "Casa de ceremonii Elit", adresa: "str. Ștefan cel Mare 12, Chișinău", capacitate: 150, pret: 12000 },
      { id: 2, nume: "Restaurant La Izvor", adresa: "str. Izvorului 5, Orhei", capacitate: 80, pret: 7000 },
      { id: 3, nume: "Vila Parc", adresa: "str. Pădurii 21, Durlești", capacitate: 40, pret: 4500 }
    ],
    evenimente: [{
      id: 101, nume: "Aniversarea Mariei – 30 de ani", tip: "Zi de naștere",
      data: formateazaData(new Date(Date.now() + 30 * MS_ZI)), buget: 40000, locatieId: 2,
      invitati: [
        { id: 1, nume: "Andrei Lungu", telefon: "069123456", email: "andrei@example.com", persoane: 2, status: "confirmat" },
        { id: 2, nume: "Elena Untu", telefon: "068555123", email: "", persoane: 1, status: "confirmat" },
        { id: 3, nume: "Ion Popescu", telefon: "079111222", email: "ion.popescu@example.com", persoane: 3, status: "asteptare" },
        { id: 4, nume: "Victoria Rusu", telefon: "060777888", email: "", persoane: 2, status: "refuzat" }
      ],
      meniu: [
        { id: 1, nume: "Platou de brânzeturi", categorie: "Aperitiv", pret: 85, vegetarian: true },
        { id: 2, nume: "Friptură de porc cu garnitură", categorie: "Fel principal", pret: 220, vegetarian: false },
        { id: 3, nume: "Risotto cu ciuperci", categorie: "Fel principal", pret: 180, vegetarian: true },
        { id: 4, nume: "Tort aniversar", categorie: "Desert", pret: 70, vegetarian: true },
        { id: 5, nume: "Limonadă de casă", categorie: "Băutură", pret: 35, vegetarian: true }
      ],
      cheltuieli: [
        { id: 1, descriere: "Decor floral", categorie: "Decor", suma: 2500 },
        { id: 2, descriere: "DJ și lumini", categorie: "Muzică", suma: 4000 }
      ],
      program: [
        { id: 1, ora: "18:00", activitate: "Primirea invitaților", responsabil: "Maria" },
        { id: 2, ora: "19:00", activitate: "Cina festivă", responsabil: "Restaurant" },
        { id: 3, ora: "21:00", activitate: "Tortul și urările", responsabil: "Andrei" },
        { id: 4, ora: "22:00", activitate: "Program artistic și dans", responsabil: "DJ" }
      ]
    }],
    idSelectat: 101
  };
}

/* ===== 5. STOCARE (localStorage + JSON) ===== */
function salveaza() {
  try { localStorage.setItem(CHEIE, JSON.stringify(stare)); }
  catch (e) { notifica("Datele nu au putut fi salvate: " + e.message, "eroare"); }
}

function structuraValida(d) {
  return d !== null && typeof d === "object" && Array.isArray(d.evenimente) && Array.isArray(d.locatii) &&
    d.evenimente.every(e => ["invitati", "meniu", "cheltuieli", "program"].every(c => Array.isArray(e[c])));
}

function incarca() {
  try {
    const text = localStorage.getItem(CHEIE);
    if (text === null) { stare = dateInitiale(); salveaza(); return; }
    const d = JSON.parse(text);
    if (!structuraValida(d)) { throw new Error("structura datelor este incorectă"); }
    stare = d;
  } catch (e) {
    stare = dateInitiale();
    notifica("Datele salvate nu au putut fi citite (" + e.message + "). Au fost restaurate datele inițiale.", "eroare");
    salveaza();
  }
}

function reimprospateaza() {                     // date modificate în altă filă
  try {
    const salvat = localStorage.getItem(CHEIE);
    if (salvat !== null && salvat !== JSON.stringify(stare)) {
      incarca();
      randeaza();
      notifica("Datele au fost reîmprospătate din memoria browserului.", "info");
    }
  } catch (e) { console.log("Reîmprospătarea a eșuat:", e.message); }
}

/* ===== 6. CĂUTARE ȘI CALCULATOR (obiect cu metode și this) ===== */
const evenimentCurent = () => stare.evenimente.find(e => e.id === stare.idSelectat) || null;
const cautaLocatie = id => stare.locatii.find(l => l.id === id) || null;

const calc = {
  ev: null,
  loc: null,
  seteaza(ev) { this.ev = ev; this.loc = ev === null ? null : cautaLocatie(ev.locatieId); },
  aduna(lista, camp) { return lista.reduce((t, x) => t + x[camp], 0); },
  persoane(status) {
    return this.ev.invitati.filter(i => i.status === status).reduce((t, i) => t + i.persoane, 0);
  },
  estimate() { return this.persoane("confirmat") + this.persoane("asteptare"); },
  perPersoana() { return this.aduna(this.ev.meniu, "pret"); },
  costMeniu() { return this.perPersoana() * this.estimate(); },
  costLocatie() { return this.loc === null ? 0 : this.loc.pret; },
  alte() { return this.aduna(this.ev.cheltuieli, "suma"); },
  total() { return this.costLocatie() + this.costMeniu() + this.alte(); },
  ramas() { return this.ev.buget - this.total(); },
  procent() {
    if (this.ev.buget <= 0) { return this.total() > 0 ? 100 : 0; }
    return Math.round(this.total() / this.ev.buget * 100);
  }
};

/* ===== 7. VALIDARE (RegExp, Number, String, throw) ===== */
function vSuma(text) {
  const c = text.trim().replace(",", ".");
  if (!RE.suma.test(c)) { throw new Error("Introduceți o sumă validă (ex: 150 sau 99.50)."); }
  if (Number(c) <= 0) { throw new Error("Suma trebuie să fie mai mare decât 0."); }
  return Math.round(Number(c) * 100) / 100;
}

function vIntreg(text, min, max, nume) {
  const n = Number(text.trim());
  if (text.trim() === "" || !Number.isInteger(n) || n < min || n > max) {
    throw new Error(nume + " trebuie să fie un număr întreg între " + min + " și " + max + ".");
  }
  return n;
}

function vText(text, min, nume) {
  const c = text.trim().replace(/\s+/g, " ");
  if (c.length < min) { throw new Error(nume + " trebuie să conțină minimum " + min + " caractere."); }
  return c;
}

const existaDeja = (lista, camp, valoare) => lista.some(x => x[camp].toLowerCase() === valoare.toLowerCase());

function eventSelectat() {
  const ev = evenimentCurent();
  if (ev === null) { throw new Error("Selectați mai întâi un eveniment."); }
  return ev;
}

/* ===== 8. ȘTERGERE ȘI MODIFICARE GENERALE ===== */
function sterge(lista, id, intrebare, dupa) {
  const i = lista.findIndex(x => x.id === id);
  if (i !== -1 && confirm(intrebare)) {
    lista.splice(i, 1);
    if (dupa) { dupa(); }
    salveaza();
    randeaza();
    notifica("Elementul a fost șters.", "info");
  }
}

function editeaza(obiect, camp, intrebare, validator) {
  const t = prompt(intrebare, obiect[camp]);
  if (t === null) { return; }
  try {
    obiect[camp] = validator(t);
    salveaza();
    randeaza();
    notifica("Modificarea a fost salvată.", "succes");
  } catch (e) { notifica(e.message, "eroare"); }
}

/* ===== 9. RANDAREA INTERFEȚEI ===== */
function randeaza() { randeazaDate(); randeazaInvitati(); }

function randeazaDate() {
  const ev = evenimentCurent();
  calc.seteaza(ev);
  $("aplicatie").classList.toggle("fara-eveniment", ev === null);
  randeazaEvenimente();
  randeazaLocatii();
  if (ev === null) { return; }
  randeazaAntet(ev);
  randeazaStatisticiInvitati(ev);
  randeazaMeniu(ev);
  randeazaBuget(ev);
  randeazaProgram(ev);
}

/* --- Evenimente --- */
function randeazaEvenimente() {
  const sortate = stare.evenimente.slice().sort((a, b) => momentEveniment(a) - momentEveniment(b));
  afiseazaLista($("listaEvenimente"), sortate, function (ev) {
    const nume = el("strong", "", ev.nume);
    nume.setAttribute("title", "Dublu clic pentru redenumire");
    const butonSterge = btn("Șterge", "sterge");
    const rand = creeazaRand(ev.id, nume, [ev.tip + " • " + ev.data, textZile(ev.data)], [butonSterge]);
    rand.classList.toggle("selectat", ev.id === stare.idSelectat);

    rand.addEventListener("click", function () {
      if (stare.idSelectat !== ev.id) { stare.idSelectat = ev.id; salveaza(); randeaza(); }
    });
    nume.addEventListener("dblclick", () =>
      editeaza(ev, "nume", "Introduceți noua denumire a evenimentului:", t => vText(t, 3, "Denumirea evenimentului")));
    butonSterge.addEventListener("click", function (event) {
      event.stopPropagation();
      sterge(stare.evenimente, ev.id, "Ștergeți evenimentul „" + ev.nume + "” împreună cu toate datele lui?", function () {
        if (stare.idSelectat === ev.id) {
          stare.idSelectat = stare.evenimente.length > 0 ? stare.evenimente[0].id : null;
        }
      });
    });
    return rand;
  }, "Nu există evenimente. Creați primul eveniment.");
}

function randeazaAntet(ev) {
  $("titluEveniment").textContent = ev.nume;
  $("detaliiEveniment").textContent = ev.tip + " • " + ev.data + " (" + textZile(ev.data) + ") • Locație: " +
    (calc.loc === null ? "neselectată" : calc.loc.nume);
  $("statisticiEveniment").innerHTML =       // doar valori numerice calculate: sigur
    stat(calc.persoane("confirmat"), "Persoane confirmate") +
    stat(calc.estimate(), "Persoane estimate") +
    stat(calc.total().toFixed(0) + " lei", "Total cheltuit") +
    stat(calc.ramas().toFixed(0) + " lei", "Buget rămas", calc.ramas() < 0 ? "negativ" : "");
}

/* --- Invitați --- */
function randeazaStatisticiInvitati(ev) {
  $("statisticiInvitati").innerHTML =
    stat(ev.invitati.length, "Invitați în listă") +
    stat(calc.persoane("confirmat"), "Persoane confirmate") +
    stat(calc.persoane("asteptare"), "Persoane în așteptare") +
    stat(calc.persoane("refuzat"), "Persoane care au refuzat");
  const est = calc.estimate();
  let mesaj, tip;
  if (calc.loc === null) {
    mesaj = "Nu a fost selectată o locație pentru acest eveniment (secțiunea Locații)."; tip = "atentie";
  } else if (est > calc.loc.capacitate) {
    mesaj = "Atenție: cele " + est + " persoane estimate depășesc capacitatea locației (" + calc.loc.capacitate + ")."; tip = "eroare";
  } else {
    mesaj = "Capacitate suficientă: " + est + " persoane estimate din " + calc.loc.capacitate + " locuri."; tip = "succes";
  }
  notaStare($("avertizareCapacitate"), mesaj, tip);
}

function randeazaInvitati() {
  const ev = calc.ev;
  if (ev === null) { return; }
  const q = v("cautareInvitat").trim().toLowerCase();
  const f = v("filtruStatus");
  const vizibili = ev.invitati.filter(i =>
    (i.nume.toLowerCase().includes(q) || i.telefon.includes(q) || i.email.toLowerCase().includes(q)) &&
    (f === "toate" || i.status === f));
  afiseazaLista($("listaInvitati"), vizibili, creeazaRandInvitat, "Niciun invitat de afișat.");
  $("contorInvitati").textContent = "Afișați: " + numaraRanduri($("listaInvitati")) + " din " + ev.invitati.length;
}

function creeazaRandInvitat(inv) {
  const persoane = inv.persoane === 1 ? "1 persoană" : inv.persoane + " persoane";
  const select = el("select", "select-status status-" + inv.status);
  select.setAttribute("aria-label", "Statusul invitatului " + inv.nume);
  for (const s in STATUSURI) {               // for...in
    const o = el("option", "", STATUSURI[s]);
    o.value = s;
    o.selected = s === inv.status;
    select.appendChild(o);
  }
  const butonSterge = btn("Șterge", "sterge");
  const contact = persoane + " • Tel: " + inv.telefon + (inv.email !== "" ? " • " + inv.email : "");
  const rand = creeazaRand(inv.id, inv.nume, [contact], [select, butonSterge]);
  rand.setAttribute("tabindex", "0");

  // Mouse
  rand.addEventListener("click", e => e.currentTarget.classList.toggle("selectat"));
  rand.addEventListener("mouseover", function (e) {
    e.currentTarget.classList.add("evidentiat");
    $("detaliiInvitat").textContent = inv.nume + " – " + STATUSURI[inv.status] + ", " + persoane + ", telefon " + inv.telefon;
  });
  rand.addEventListener("mouseout", function (e) {
    e.currentTarget.classList.remove("evidentiat");
    $("detaliiInvitat").textContent = TEXT_IMPLICIT;
  });

  // Tastatură: navigare prin frați, Enter = confirmat, Shift + Enter = refuzat
  rand.addEventListener("keydown", function (e) {
    if (e.target !== e.currentTarget) { return; }
    if (e.key === "ArrowDown" && rand.nextElementSibling !== null) {
      e.preventDefault();
      rand.nextElementSibling.focus();
    } else if (e.key === "ArrowUp" && rand.previousElementSibling !== null) {
      e.preventDefault();
      rand.previousElementSibling.focus();
    } else if (e.key === "Enter") {
      const nou = e.shiftKey ? "refuzat" : "confirmat";
      if (inv.status !== nou) {
        const randNou = schimbaStatus(inv, nou, rand);
        if (randNou !== null) { randNou.focus(); }
      }
    }
  });

  select.addEventListener("click", e => e.stopPropagation());
  select.addEventListener("change", function (e) {
    e.stopPropagation();
    schimbaStatus(inv, e.target.value, rand);
  });
  butonSterge.addEventListener("click", function (e) {
    e.stopPropagation();
    const id = Number(e.target.parentNode.getAttribute("data-id"));   // parentNode
    sterge(calc.ev.invitati, id, "Ștergeți invitatul „" + inv.nume + "”?");
  });
  return rand;
}

// Schimbă statusul și înlocuiește rândul vechi cu unul nou (replaceChild)
function schimbaStatus(inv, nou, randVechi) {
  inv.status = nou;
  salveaza();
  randeazaDate();
  let randNou = null;
  if (v("filtruStatus") === "toate") {
    randNou = creeazaRandInvitat(inv);
    randVechi.parentNode.replaceChild(randNou, randVechi);
  } else {
    randeazaInvitati();
  }
  notifica(inv.nume + ": " + STATUSURI[nou] + ".", "info");
  return randNou;
}

/* --- Locații --- */
function randeazaLocatii() {
  afiseazaLista($("listaLocatii"), stare.locatii, function (l) {
    const ev = calc.ev;
    const aleasa = ev !== null && ev.locatieId === l.id;
    const linii = [l.adresa, "Capacitate: " + l.capacitate + " persoane • Preț: " + lei(l.pret)];
    if (aleasa) { linii.push(el("span", "eticheta-selectata", "Locația selectată pentru eveniment")); }
    if (ev !== null) {
      const ok = calc.estimate() <= l.capacitate;
      linii.push(el("span", ok ? "compatibil" : "incompatibil", ok ?
        "Încap cele " + calc.estimate() + " persoane estimate." :
        "Capacitate insuficientă pentru " + calc.estimate() + " persoane estimate."));
    }
    const alege = btn(aleasa ? "Selectată" : "Selectează");
    alege.disabled = ev === null || aleasa;
    const butonSterge = btn("Șterge", "sterge");
    const card = creeazaRand(l.id, l.nume, linii, [alege, butonSterge]);
    card.classList.toggle("selectat", aleasa);

    alege.addEventListener("click", function () {
      calc.ev.locatieId = l.id;
      salveaza();
      randeaza();
      notifica(calc.estimate() > l.capacitate ?
        "Locația a fost selectată, dar capacitatea ei este depășită." : "Locația „" + l.nume + "” a fost selectată.",
        calc.estimate() > l.capacitate ? "eroare" : "succes");
    });
    butonSterge.addEventListener("click", function () {
      if (stare.evenimente.some(e => e.locatieId === l.id)) {
        notifica("Locația „" + l.nume + "” este folosită de un eveniment și nu poate fi ștearsă.", "eroare");
      } else {
        sterge(stare.locatii, l.id, "Ștergeți locația „" + l.nume + "”?");
      }
    });
    return card;
  }, "Nu există locații. Adăugați prima locație.");
}

/* --- Meniu --- */
function randeazaMeniu(ev) {
  const lista = $("listaMeniu"), sumar = $("sumarMeniu"), filtru = v("filtruCategorieMeniu");
  goleste(lista);
  goleste(sumar);
  let afisate = 0;
  for (const fel of ev.meniu) {
    if (filtru !== "toate" && fel.categorie !== filtru) { continue; }   // continue
    lista.appendChild(creeazaRandMeniu(fel));
    afisate++;
  }
  if (afisate === 0) { lista.appendChild(el("li", "rand gol", "Niciun fel de mâncare de afișat.")); }

  const totaluri = {};
  for (const fel of ev.meniu) { totaluri[fel.categorie] = (totaluri[fel.categorie] || 0) + fel.pret; }
  const veg = ev.meniu.filter(f => f.vegetarian).length;
  sumar.appendChild(linie("Feluri în meniu", ev.meniu.length + " (din care vegetariene: " + veg + ")"));
  for (const c in totaluri) { sumar.appendChild(linie(c + " (pe persoană)", lei(totaluri[c]))); }
  sumar.appendChild(linie("Cost meniu pe persoană", lei(calc.perPersoana()), "evidentiata"));
  sumar.appendChild(linie("Persoane estimate (confirmate + în așteptare)", String(calc.estimate())));
  sumar.appendChild(linie("Cost total estimat al meniului", lei(calc.costMeniu()), "evidentiata"));
}

function creeazaRandMeniu(fel) {
  const etichete = el("span");
  etichete.appendChild(el("span", "eticheta-mica " + clasaCategorie(fel.categorie), fel.categorie));
  if (fel.vegetarian) { etichete.appendChild(el("span", "eticheta-mica vegetarian", "Vegetarian")); }
  const pret = el("span", "valoare-editabila", lei(fel.pret) + " / pers.");
  pret.setAttribute("title", "Dublu clic pentru modificarea prețului");
  const butonSterge = btn("Șterge", "sterge");

  pret.addEventListener("dblclick", () => editeaza(fel, "pret", "Introduceți noul preț pe persoană (lei):", vSuma));
  butonSterge.addEventListener("click", () =>
    sterge(calc.ev.meniu, fel.id, "Eliminați „" + fel.nume + "” din meniu?"));
  return creeazaRand(fel.id, fel.nume, [etichete], [pret, butonSterge]);
}

/* --- Buget --- */
function randeazaBuget(ev) {
  const sumar = $("liniiBuget");
  goleste(sumar);
  $("bugetTotal").value = ev.buget;
  sumar.appendChild(linie("Buget total", lei(ev.buget), "evidentiata"));
  sumar.appendChild(linie("Închirierea locației", lei(calc.costLocatie())));
  sumar.appendChild(linie("Meniu (estimare)", lei(calc.costMeniu())));
  sumar.appendChild(linie("Alte cheltuieli", lei(calc.alte())));
  sumar.appendChild(linie("Total cheltuit", lei(calc.total()), "evidentiata"));
  sumar.appendChild(linie("Buget rămas", lei(calc.ramas()), calc.ramas() < 0 ? "negativ" : "pozitiv"));

  const totaluri = {};
  for (const c of ev.cheltuieli) { totaluri[c.categorie] = (totaluri[c.categorie] || 0) + c.suma; }
  for (const cat in totaluri) { sumar.appendChild(linie("   • " + cat, lei(totaluri[cat]))); }

  const p = calc.procent();                   // bara de progres: style + classList
  const bara = $("progresBuget");
  bara.style.width = Math.min(p, 100) + "%";
  bara.classList.toggle("depasit", p > 100);
  bara.classList.toggle("atentie", p > 80 && p <= 100);
  if (p > 100) { notaStare($("textProgres"), "Bugetul este depășit: s-a folosit " + p + "% din suma disponibilă.", "eroare"); }
  else if (p > 80) { notaStare($("textProgres"), "Atenție: s-a folosit " + p + "% din buget.", "atentie"); }
  else { notaStare($("textProgres"), "S-a folosit " + p + "% din buget.", "succes"); }

  afiseazaLista($("listaCheltuieli"), ev.cheltuieli, function (c) {
    const eticheta = el("span");
    eticheta.appendChild(el("span", "eticheta-mica", c.categorie));
    const suma = el("span", "valoare-editabila", lei(c.suma));
    suma.setAttribute("title", "Dublu clic pentru modificarea sumei");
    const butonSterge = btn("Șterge", "sterge");
    suma.addEventListener("dblclick", () => editeaza(c, "suma", "Introduceți noua sumă (lei):", vSuma));
    butonSterge.addEventListener("click", () => sterge(ev.cheltuieli, c.id, "Ștergeți cheltuiala „" + c.descriere + "”?"));
    return creeazaRand(c.id, c.descriere, [eticheta], [suma, butonSterge]);
  }, "Nu există cheltuieli suplimentare.");
}

/* --- Program --- */
function randeazaProgram(ev) {
  afiseazaLista($("listaProgram"), ev.program, function (m) {
    const titlu = el("div");
    const activitate = el("strong", "", m.activitate);
    activitate.setAttribute("title", "Dublu clic pentru modificare");
    titlu.appendChild(el("span", "ora-program", m.ora));
    titlu.appendChild(activitate);
    const butonSterge = btn("Șterge", "sterge");
    activitate.addEventListener("dblclick", () =>
      editeaza(m, "activitate", "Introduceți noua denumire a activității:", t => vText(t, 3, "Activitatea")));
    butonSterge.addEventListener("click", () => sterge(ev.program, m.id, "Ștergeți din program: „" + m.activitate + "”?"));
    return creeazaRand(m.id, titlu, m.responsabil !== "" ? ["Responsabil: " + m.responsabil] : [], [butonSterge]);
  }, "Programul evenimentului este gol.");

  if (ev.program.length === 0) { notaStare($("sumarProgram"), "", ""); return; }
  const primul = ev.program[0], ultimul = ev.program[ev.program.length - 1];
  const durata = minute(ultimul.ora) - minute(primul.ora);
  notaStare($("sumarProgram"), ev.program.length + " momente programate, între " + primul.ora + " și " +
    ultimul.ora + " (" + Math.floor(durata / 60) + " h " + (durata % 60) + " min).", "succes");
}

/* ===== 10. FEREASTRA MODALĂ (rezumat) ===== */
function deschideRezumat() {
  const ev = evenimentCurent();
  if (ev === null) { return; }
  const continut = $("continutRezumat");
  goleste(continut);
  $("modal").querySelector("h2").textContent = "Rezumat: " + ev.nume;      // querySelector
  const linii = [
    ["Eveniment", ev.nume + " (" + ev.tip + ")"],
    ["Data", ev.data + " – " + textZile(ev.data)],
    ["Locația", calc.loc === null ? "neselectată" : calc.loc.nume + " (" + calc.loc.adresa + ")"],
    ["Invitați", ev.invitati.length + " invitați; confirmate: " + calc.persoane("confirmat") + ", în așteptare: " + calc.persoane("asteptare")],
    ["Meniu", ev.meniu.length > 0 ? ev.meniu.map(f => f.nume).join(", ") : "meniul este gol"],
    ["Cost meniu estimat", lei(calc.costMeniu())],
    ["Buget", "cheltuit " + lei(calc.total()) + " din " + lei(ev.buget) + " (rămas: " + lei(calc.ramas()) + ")"],
    ["Program", ev.program.length > 0 ? ev.program.map(m => m.ora + " " + m.activitate).join("; ") : "programul este gol"]
  ];
  for (const [eticheta, valoare] of linii) {
    const p = el("p");
    p.appendChild(el("strong", "", eticheta + ": "));
    p.appendChild(el("span", "", valoare));
    continut.appendChild(p);
  }
  $("fundalModal").classList.add("activ");
}

const inchideRezumat = () => $("fundalModal").classList.remove("activ");

/* ===== 11. NAVIGARE, SALUT, BROWSER ===== */
// Activează o secțiune și o reflectă în adresa paginii (Location: location.hash)
function activeazaSectiune(nume) {
  for (const s of document.getElementsByClassName("sectiune")) {            // getElementsByClassName
    s.classList.toggle("activ", s.id === "sectiune-" + nume);
  }
  for (const t of document.querySelectorAll(".buton-tab")) {                // querySelectorAll
    t.classList.toggle("activ", t.getAttribute("data-sectiune") === nume);  // getAttribute
  }
  if (location.hash !== "#" + nume) { location.hash = nume; }
}

function sectiuneDinAdresa() {
  const nume = location.hash.replace("#", "");
  return SECTIUNI.includes(nume) ? nume : "invitati";
}

function afiseazaInfo() {
  const acum = new Date(), ora = acum.getHours();
  let salut;
  if (ora < 12) { salut = "Bună dimineața!"; }
  else if (ora < 18) { salut = "Bună ziua!"; }
  else { salut = "Bună seara!"; }
  $("salutText").textContent = salut + " Astăzi este " + ZILE[acum.getDay()] + ", " + formateazaData(acum) + ".";
  $("infoBrowser").innerText = "Limba browserului: " + navigator.language + " • Ecran: " +      // navigator, screen
    screen.width + " × " + screen.height + " px • Conexiune: " + (navigator.onLine ? "online" : "offline");
}

function actualizeazaFereastra() {              // window
  const l = window.innerWidth;
  const categorie = l < 600 ? "ecran mic" : l <= 1000 ? "ecran mediu" : "ecran mare";
  $("infoFereastra").textContent = "Fereastra browserului: " + l + " × " + window.innerHeight + " px (" + categorie + ")";
  document.body.classList.toggle("ecran-mic", l < 600);
}

/* ===== 12. FORMULARE (addEventListener + preventDefault) ===== */
function formular(id, idMesaj, actiune) {
  const form = $(id);
  form.addEventListener("submit", function (event) {
    event.preventDefault();
    try {
      const mesaj = actiune();
      salveaza();
      golesteCampuri(form);
      randeaza();
      afiseazaMesaj($(idMesaj), mesaj, "succes");
    } catch (eroare) {
      afiseazaMesaj($(idMesaj), eroare.message, "eroare");
    }
  });
}

function ataseazaFormulare() {
  formular("formEveniment", "mesajEveniment", function () {
    const nume = vText(v("numeEveniment"), 3, "Denumirea evenimentului");
    if (!TIPURI.includes(v("tipEveniment"))) { throw new Error("Selectați un tip de eveniment valid."); }
    const data = v("dataEveniment").trim();
    if (zileRamase(data) < 0) { throw new Error("Data evenimentului nu poate fi în trecut."); }
    const nou = { id: genereazaId(stare.evenimente), nume: nume, tip: v("tipEveniment"), data: data,
      buget: vSuma(v("bugetEveniment")), locatieId: null, invitati: [], meniu: [], cheltuieli: [], program: [] };
    stare.evenimente.push(nou);
    stare.idSelectat = nou.id;
    $("tipEveniment").value = "";
    activeazaSectiune("invitati");
    notifica("Evenimentul „" + nou.nume + "” a fost creat.", "succes");
    return "";
  });

  formular("formInvitat", "mesajInvitat", function () {
    const ev = eventSelectat();
    const nume = v("numeInvitat").trim().replace(/\s+/g, " "), telefon = v("telefonInvitat").trim(), email = v("emailInvitat").trim();
    if (!RE.nume.test(nume)) { throw new Error("Numele trebuie să conțină minimum 3 caractere (doar litere, spații și cratimă)."); }
    if (!RE.telefon.test(telefon)) { throw new Error("Telefonul trebuie să aibă formatul 0XXXXXXXX (exact 9 cifre, prima fiind 0)."); }
    if (email !== "" && !RE.email.test(email)) { throw new Error("Adresa de e-mail nu are un format valid."); }
    const persoane = vIntreg(v("persoaneInvitat"), 1, 10, "Numărul de persoane");
    if (existaDeja(ev.invitati, "nume", nume)) { throw new Error("Invitatul există deja în lista evenimentului."); }
    ev.invitati.push({ id: genereazaId(ev.invitati), nume: capitalizeaza(nume), telefon: telefon, email: email,
      persoane: persoane, status: v("statusInvitat") });
    $("numeInvitat").focus();
    return "Invitatul a fost adăugat cu succes.";
  });

  formular("formLocatie", "mesajLocatie", function () {
    const nume = vText(v("numeLocatie"), 3, "Denumirea locației");
    const adresa = vText(v("adresaLocatie"), 5, "Adresa");
    const capacitate = vIntreg(v("capacitateLocatie"), 1, 5000, "Capacitatea");
    const pret = vSuma(v("pretLocatie"));
    if (existaDeja(stare.locatii, "nume", nume)) { throw new Error("O locație cu această denumire există deja."); }
    stare.locatii.push({ id: genereazaId(stare.locatii), nume: nume, adresa: adresa, capacitate: capacitate, pret: pret });
    return "Locația a fost adăugată cu succes.";
  });

  formular("formMeniu", "mesajMeniu", function () {
    const ev = eventSelectat();
    const nume = vText(v("numeFel"), 3, "Denumirea felului");
    if (!CAT_MENIU.includes(v("categorieFel"))) { throw new Error("Selectați o categorie validă."); }
    const pret = vSuma(v("pretFel"));
    if (existaDeja(ev.meniu, "nume", nume)) { throw new Error("Acest fel există deja în meniu."); }
    ev.meniu.push({ id: genereazaId(ev.meniu), nume: nume.charAt(0).toUpperCase() + nume.slice(1),
      categorie: v("categorieFel"), pret: pret, vegetarian: $("vegetarFel").checked });
    return "Felul a fost adăugat în meniu.";
  });

  formular("formBugetTotal", "mesajBugetTotal", function () {
    eventSelectat().buget = vSuma(v("bugetTotal"));
    return "Bugetul a fost actualizat.";
  });

  formular("formCheltuiala", "mesajCheltuiala", function () {
    const ev = eventSelectat();
    const descriere = vText(v("descriereCheltuiala"), 3, "Descrierea cheltuielii");
    if (!CAT_BUGET.includes(v("categorieCheltuiala"))) { throw new Error("Selectați o categorie validă."); }
    ev.cheltuieli.push({ id: genereazaId(ev.cheltuieli), descriere: descriere,
      categorie: v("categorieCheltuiala"), suma: vSuma(v("sumaCheltuiala")) });
    return "Cheltuiala a fost adăugată.";
  });

  formular("formProgram", "mesajProgram", function () {
    const ev = eventSelectat();
    const ora = v("oraProgram").trim();
    if (!RE.ora.test(ora)) { throw new Error("Ora trebuie introdusă în formatul HH:MM (ex: 19:30)."); }
    const activitate = vText(v("activitateProgram"), 3, "Activitatea");
    let existent;
    for (const m of ev.program) {               // break la prima potrivire
      if (m.ora === ora) { existent = m; break; }
    }
    if (existent !== undefined) { throw new Error("La ora " + ora + " este deja programat: " + existent.activitate + "."); }
    ev.program.push({ id: genereazaId(ev.program), ora: ora, activitate: activitate, responsabil: v("responsabilProgram").trim() });
    ev.program.sort((a, b) => (a.ora < b.ora ? -1 : a.ora > b.ora ? 1 : 0));
    return "Momentul a fost adăugat în program.";
  });

  $("anuleazaUltima").addEventListener("click", function () {   // pop
    const ev = evenimentCurent();
    if (ev === null) { return; }
    if (ev.cheltuieli.length === 0) { notifica("Nu există cheltuieli de anulat.", "eroare"); return; }
    const scoasa = ev.cheltuieli.pop();
    salveaza();
    randeaza();
    notifica("Ultima cheltuială („" + scoasa.descriere + "”) a fost anulată.", "info");
  });
}

/* ===== 13. EVENIMENTE: câmpuri, navigare, tastatură, fereastră ===== */
function ataseazaEvenimente() {
  // Validarea în timp real a textului introdus (input + RegExp)
  const litere = /[^a-zA-ZăâîșțşţĂÂÎȘȚŞŢ\s-]/g, cifre = /[^0-9]/g, sume = /[^0-9.,]/g;
  const filtre = { numeInvitat: litere, telefonInvitat: cifre, persoaneInvitat: cifre, capacitateLocatie: cifre,
    dataEveniment: /[^0-9.]/g, oraProgram: /[^0-9:]/g, bugetEveniment: sume, pretLocatie: sume,
    pretFel: sume, bugetTotal: sume, sumaCheltuiala: sume };
  for (const id in filtre) {
    $(id).addEventListener("input", e => { e.target.value = e.target.value.replace(filtre[id], ""); });
  }

  // Căutare și filtrare
  $("cautareInvitat").addEventListener("input", randeazaInvitati);
  $("filtruStatus").addEventListener("change", randeazaInvitati);
  $("filtruCategorieMeniu").addEventListener("change", randeaza);
  $("cautareInvitat").addEventListener("keydown", function (e) {
    if (e.key === "Escape") { e.target.value = ""; randeazaInvitati(); }
    else if (e.key === "ArrowDown" && $("listaInvitati").firstChild !== null) {
      e.preventDefault();
      $("listaInvitati").firstChild.focus();
    }
  });

  // focus / blur pe câmpurile obligatorii
  for (const camp of document.getElementsByClassName("camp-obligatoriu")) {
    camp.addEventListener("blur", e => e.target.classList.toggle("invalid", e.target.value.trim() === ""));
    camp.addEventListener("focus", e => e.target.classList.remove("invalid"));
  }

  // Taburi, modal, reset, „Înapoi sus"
  document.querySelectorAll(".buton-tab").forEach(b =>
    b.addEventListener("click", e => activeazaSectiune(e.currentTarget.getAttribute("data-sectiune"))));
  $("butonRezumat").addEventListener("click", deschideRezumat);
  $("inchideModal").addEventListener("click", inchideRezumat);
  $("fundalModal").addEventListener("click", inchideRezumat);
  $("modal").addEventListener("click", e => e.stopPropagation());
  $("butonReset").addEventListener("click", function () {
    if (confirm("Ștergeți toate datele și reveniți la datele demonstrative?")) {
      stare = dateInitiale();
      salveaza();
      randeaza();
      activeazaSectiune("invitati");
      notifica("Datele demonstrative au fost restaurate.", "info");
    }
  });
  $("butonSus").addEventListener("click", () => window.scrollTo({ top: 0, behavior: "smooth" }));

  // Scurtături de tastatură: Ctrl + K, Ctrl + S, Alt + N, Escape
  document.addEventListener("keydown", function (e) {
    const ctrl = e.ctrlKey || e.metaKey;
    if (ctrl && e.key.toLowerCase() === "k") {
      e.preventDefault();
      activeazaSectiune("invitati");
      $("cautareInvitat").focus();
    } else if (ctrl && e.key.toLowerCase() === "s") {
      e.preventDefault();
      salveaza();
      notifica("Datele au fost salvate (Ctrl + S).", "succes");
    } else if (e.altKey && e.code === "KeyN") {
      e.preventDefault();
      $("numeEveniment").focus();
    } else if (e.key === "Escape") {
      inchideRezumat();
    }
  });

  // Fereastra browserului: resize, scroll, focus, blur, hashchange
  window.addEventListener("resize", actualizeazaFereastra);
  window.addEventListener("scroll", () => { $("butonSus").style.display = window.scrollY > 300 ? "block" : "none"; });
  window.addEventListener("focus", function () {
    $("stareFereastra").textContent = "Fereastră activă";
    $("stareFereastra").classList.remove("inactiva");
    reimprospateaza();
  });
  window.addEventListener("blur", function () {
    $("stareFereastra").textContent = "Fereastră inactivă – datele au fost salvate";
    $("stareFereastra").classList.add("inactiva");
    salveaza();
  });
  window.addEventListener("hashchange", () => activeazaSectiune(sectiuneDinAdresa()));
}

/* ===== 14. INIȚIALIZARE (DOMContentLoaded) ===== */
document.addEventListener("DOMContentLoaded", function () {
  incarca();
  afiseazaInfo();
  actualizeazaFereastra();
  ataseazaFormulare();
  ataseazaEvenimente();
  randeaza();
  activeazaSectiune(sectiuneDinAdresa());
  console.log("EventPlanner inițializat. Evenimente încărcate:", stare.evenimente.length);
});