(function (root) {
  'use strict';

  var VOWELS = {
    rri: ['ঋ', 'ৃ'], OI: ['ঐ', 'ৈ'], OU: ['ঔ', 'ৌ'], ee: ['ঈ', 'ী'], oo: ['উ', 'ু'],
    I: ['ঈ', 'ী'], U: ['ঊ', 'ূ'], a: ['আ', 'া'], i: ['ই', 'ি'], u: ['উ', 'ু'],
    e: ['এ', 'ে'], O: ['ও', 'ো'], o: ['অ', '']
  };
  var CONS = {
    kkh: 'ক্ষ', gg: 'জ্ঞ', Ng: 'ঙ', NG: 'ঞ',
    kh: 'খ', gh: 'ঘ', ch: 'ছ', jh: 'ঝ', Th: 'ঠ', Dh: 'ঢ', th: 'থ', dh: 'ধ',
    ph: 'ফ', bh: 'ভ', sh: 'শ', Sh: 'ষ', Rh: 'ঢ়',
    k: 'ক', g: 'গ', c: 'চ', j: 'জ', T: 'ট', D: 'ড', N: 'ণ', t: 'ত', d: 'দ',
    n: 'ন', p: 'প', f: 'ফ', b: 'ব', v: 'ভ', m: 'ম', z: 'য', r: 'র', l: 'ল',
    S: 'শ', s: 'স', h: 'হ', R: 'ড়', q: 'ক', x: 'ক্স'
  };
  var BN_DIGITS = '০১২৩৪৫৬৭৮৯';

  function tokenizeAvro(s) {
    var toks = [], i = 0;
    while (i < s.length) {
      var rest = s.slice(i), m;
      if (rest.indexOf('t``') === 0) { toks.push({ t: 'sign', v: 'ৎ' }); i += 3; continue; }
      if (rest.indexOf('nggh') === 0) { toks.push({ t: 'c', v: 'ঙ্ঘ' }); i += 4; continue; }
      if (rest.indexOf('ngg') === 0) { toks.push({ t: 'c', v: 'ঙ্গ' }); i += 3; continue; }
      if (rest.indexOf(',,') === 0) { toks.push({ t: 'sign', v: '্‌' }); i += 2; continue; }
      if (rest.indexOf('.`') === 0) { toks.push({ t: 'raw', v: '.' }); i += 2; continue; }
      if (rest.indexOf('rr') === 0) { toks.push({ t: 'rr', v: 'র' }); i += 2; continue; }
      if (rest.indexOf('ng') === 0) {
        var after = rest.charAt(2);
        if (after && 'aeiouAEIOU'.indexOf(after) >= 0) { toks.push({ t: 'c', v: 'ঙ' }); }
        else { toks.push({ t: 'sign', v: 'ং' }); }
        i += 2; continue;
      }
      m = rest.match(/^(rri|OI|OU|ee|oo)/);
      if (m) { toks.push({ t: 'v', k: m[1] }); i += m[1].length; continue; }
      m = rest.match(/^(kkh|gg|Ng|NG|kh|gh|ch|jh|Th|Dh|th|dh|ph|bh|sh|Sh|Rh)/);
      if (m) { toks.push({ t: 'c', v: CONS[m[1]] }); i += m[1].length; continue; }
      var ch = rest.charAt(0);
      if (ch === '`') { toks.push({ t: 'sep' }); i++; continue; }
      if (ch === '^') { toks.push({ t: 'sign', v: 'ঁ' }); i++; continue; }
      if (ch === ':') { toks.push({ t: 'sign', v: 'ঃ' }); i++; continue; }
      if (ch === '$') { toks.push({ t: 'raw', v: '৳' }); i++; continue; }
      if (ch === '.') { toks.push({ t: 'raw', v: '।' }); i++; continue; }
      if (ch >= '0' && ch <= '9') { toks.push({ t: 'raw', v: BN_DIGITS[+ch] }); i++; continue; }
      if (ch === 'y' || ch === 'Y') { toks.push({ t: 'y' }); i++; continue; }
      if (ch === 'w') { toks.push({ t: 'w' }); i++; continue; }
      if (ch === 'Z') { toks.push({ t: 'phala', v: '্য' }); i++; continue; }
      if (VOWELS[ch]) { toks.push({ t: 'v', k: ch }); i++; continue; }
      if (CONS[ch]) { toks.push({ t: 'c', v: CONS[ch], k: ch }); i++; continue; }
      toks.push({ t: 'raw', v: ch }); i++;
    }
    return toks;
  }

  function avroConvert(s) {
    var toks = tokenizeAvro(s), out = '', prev = 'start', lastKar = '';
    for (var idx = 0; idx < toks.length; idx++) {
      var tk = toks[idx], next = toks[idx + 1];
      if (tk.t === 'sep') { prev = 'sep'; lastKar = ''; continue; }
      if (tk.t === 'raw') { out += tk.v; prev = 'closed'; lastKar = ''; continue; }
      if (tk.t === 'sign') { out += tk.v; prev = 'closed'; lastKar = ''; continue; }
      if (tk.t === 'phala') { if (out.slice(-1) === 'আ') out = out.slice(0,-1) + 'অ্যা'; else out += tk.v; prev = 'phala'; continue; }
      if (tk.t === 'y') {
        if (prev === 'open') { out += '্য'; prev = 'phala'; }
        else if (prev === 'start' || prev === 'sep') {
          if (next && next.t === 'v' && next.k === 'a') { out += 'ইয়া'; idx++; }
          else { out += 'ইয়'; }
          prev = 'closed'; lastKar = '';
        } else { out += 'য়'; prev = 'closed'; lastKar = ''; }
        continue;
      }
      if (tk.t === 'w') {
        if (prev === 'open') { out += '্ব'; prev = 'phala'; }
        else if (prev === 'start' || prev === 'sep') {
          if (next && next.t === 'v' && next.k === 'a') { out += 'ওয়া'; idx++; }
          else { out += 'ওয়'; }
          prev = 'closed'; lastKar = '';
        } else { out += 'ওয়'; prev = 'closed'; lastKar = ''; }
        continue;
      }
      if (tk.t === 'rr') {
        if (next && (next.t === 'c' || next.t === 'y' || next.t === 'w')) {
          out += 'র্'; prev = 'reph';
        } else { out += 'রর'; prev = 'open'; }
        lastKar = ''; continue;
      }
      if (tk.t === 'v') {
        var pair = VOWELS[tk.k];
        if (prev === 'open' || prev === 'phala') {
          if (tk.k === 'o') { }
          else { out += pair[1]; lastKar = pair[1]; }
          prev = 'closed';
        } else if (tk.k === 'a' && (lastKar === 'ি' || lastKar === 'ে' || lastKar === 'ৈ')) {
          out += 'য়া'; prev = 'closed'; lastKar = 'া';
        } else {
          out += pair[0]; prev = 'closed'; lastKar = '';
        }
        continue;
      }
      if (tk.t === 'c') {
        if (prev === 'open') {
          if (tk.k === 'r') { out += '্র'; prev = 'phala'; }
          else { out += '্' + tk.v; prev = 'open'; }
        } else {
          out += tk.v; prev = 'open';
        }
        lastKar = ''; continue;
      }
    }
    return out;
  }

  var BIJOY = {
    q: 'ঙ', Q: 'ং', w: 'য', W: 'য়', e: 'ড', E: 'ঢ', r: 'প', R: 'ফ', t: 'ট', T: 'ঠ',
    y: 'চ', Y: 'ছ', u: 'জ', U: 'ঝ', i: 'হ', I: 'ঞ', o: 'গ', O: 'ঘ', p: 'ড়', P: 'ঢ়',
    a: 'ৃ', A: 'র্', s: 'ু', S: 'ূ', d: 'ি', D: 'ী', f: 'া', F: 'অ',
    h: 'ব', H: 'ভ', j: 'ক', J: 'খ', k: 'ত', K: 'থ', l: 'দ', L: 'ধ',
    z: '্র', Z: '্য', x: 'ও', X: 'ৗ', c: 'ে', C: 'ৈ', v: 'র', V: 'ল',
    b: 'ন', B: 'ণ', n: 'স', N: 'ষ', m: 'ম', M: 'শ', '\\': 'ৎ', '|': 'ঃ',
    '&': 'ঁ', '$': '৳'
  };
  var PRE_KAR = { 'ি': 1, 'ে': 1, 'ৈ': 1 };
  var KAR_TO_VOWEL = { 'া': 'আ', 'ি': 'ই', 'ী': 'ঈ', 'ু': 'উ', 'ূ': 'ঊ', 'ৃ': 'ঋ', 'ে': 'এ', 'ৈ': 'ঐ', 'ো': 'ও', 'ৌ': 'ঔ' };

  function BijoyEngine() { this.pendingKar = ''; this.pendingG = false; }
  BijoyEngine.prototype.reset = function () { this.pendingKar = ''; this.pendingG = false; };
  BijoyEngine.prototype.hasPending = function () { return !!(this.pendingKar || this.pendingG); };
  BijoyEngine.prototype.feed = function (key) {
    if (key === 'g') { var pre = '';
      if (this.pendingKar) { pre = this.pendingKar; this.pendingKar = ''; }
      if (this.pendingG) { pre += '্'; }
      this.pendingG = true;
      return pre;
    }
    if (key === 'G') { this.reset(); return '।'; }
    var ch = BIJOY[key];
    if (ch === undefined) {
      if (key >= '0' && key <= '9') ch = BN_DIGITS[+key];
      else { var flushed = this.flush(); return flushed + key; }
    }
    if (this.pendingG) {
      this.pendingG = false;
      if (KAR_TO_VOWEL[ch]) return KAR_TO_VOWEL[ch];
      if (ch === 'ও') return 'ঔ';
      return '্' + ch;
    }
    if (PRE_KAR[ch]) {
      var old = this.pendingKar;
      this.pendingKar = ch;
      return old;
    }
    if (this.pendingKar) {
      var kar = this.pendingKar; this.pendingKar = '';
      if (kar === 'ে' && ch === 'া') return 'ো'; return ch + kar;
    }
    return ch;
  };
  BijoyEngine.prototype.feed2 = function (key) {
    if (this._awaitO) {
      this._awaitO = false;
      if (key === 'f') return { insert: this._awaitCons + 'ো', replacePrev: 2 };
      if (key === 'X') return { insert: this._awaitCons + 'ৌ', replacePrev: 2 };
      var r = this.feed(key);
      return { insert: r, replacePrev: 0 };
    }
    if (this.pendingKar === 'ে' && BIJOY[key] && !PRE_KAR[BIJOY[key]] && key !== 'g' && key !== 'G') {
      var cons = BIJOY[key];
      this.pendingKar = '';
      this._awaitO = true; this._awaitCons = cons;
      return { insert: cons + 'ে', replacePrev: 0 };
    }
    return { insert: this.feed(key), replacePrev: 0 };
  };
  BijoyEngine.prototype.flush = function () {
    var s = '';
    if (this.pendingG) s += '্';
    if (this.pendingKar) s += this.pendingKar;
    this.reset(); this._awaitO = false;
    return s;
  };
  function bijoyConvert(keys) {
    var eng = new BijoyEngine(), out = '';
    for (var i = 0; i < keys.length; i++) {
      var r = eng.feed2(keys[i]);
      if (r.replacePrev) out = out.slice(0, -r.replacePrev);
      out += r.insert;
    }
    return out + eng.flush();
  }

  var DICT = {
    ami: 'আমি', tumi: 'তুমি', apni: 'আপনি', tui: 'তুই', se: 'সে', tara: 'তারা', amra: 'আমরা',
    tomra: 'তোমরা', apnara: 'আপনারা', amar: 'আমার', tomar: 'তোমার', apnar: 'আপনার', tar: 'তার',
    amader: 'আমাদের', tomader: 'তোমাদের', tader: 'তাদের', amake: 'আমাকে', tomake: 'তোমাকে',
    apnake: 'আপনাকে', take: 'তাকে', ki: 'কি', ke: 'কে', keno: 'কেন', kivabe: 'কীভাবে',
    kothay: 'কোথায়', kotha: 'কথা', kokhon: 'কখন', kemon: 'কেমন', koto: 'কত', konta: 'কোনটা',
    kon: 'কোন', kar: 'কার', kake: 'কাকে', kiser: 'কিসের', kichu: 'কিছু', keu: 'কেউ',
    valo: 'ভালো', bhalo: 'ভালো', kharap: 'খারাপ', acho: 'আছো', achen: 'আছেন', achi: 'আছি',
    ache: 'আছে', achis: 'আছিস', chilam: 'ছিলাম', chilo: 'ছিল', chile: 'ছিলে', chilen: 'ছিলেন',
    hobe: 'হবে', hobo: 'হবো', hoy: 'হয়', hoyeche: 'হয়েছে', hoyechilo: 'হয়েছিল', hote: 'হতে',
    ajke: 'আজকে', aj: 'আজ', kalke: 'কালকে', kal: 'কাল', ekhon: 'এখন', tokhon: 'তখন',
    pore: 'পরে', age: 'আগে', shokal: 'সকাল', sokal: 'সকাল', bikel: 'বিকেল', bikal: 'বিকাল',
    raat: 'রাত', rat: 'রাত', dupur: 'দুপুর', shondha: 'সন্ধ্যা', sondha: 'সন্ধ্যা', din: 'দিন',
    ghum: 'ঘুম', khabar: 'খাবার', khawa: 'খাওয়া', khabo: 'খাবো', khabe: 'খাবে', kheye: 'খেয়ে',
    pani: 'পানি', cha: 'চা', bhaat: 'ভাত', vat: 'ভাত', mach: 'মাছ', mangsho: 'মাংস',
    basha: 'বাসা', basa: 'বাসা', bashay: 'বাসায়', basay: 'বাসায়', bari: 'বাড়ি', ghor: 'ঘর', ghore: 'ঘরে', school: 'স্কুল',
    college: 'কলেজ', office: 'অফিস', kaj: 'কাজ', kajta: 'কাজটা', taka: 'টাকা', dam: 'দাম',
    manush: 'মানুষ', manus: 'মানুষ', chele: 'ছেলে', meye: 'মেয়ে', bondhu: 'বন্ধু',
    vai: 'ভাই', bhai: 'ভাই', bon: 'বোন', baba: 'বাবা', ma: 'মা', maa: 'মা', abbu: 'আব্বু',
    ammu: 'আম্মু', sir: 'স্যার', madam: 'ম্যাডাম', dhonnobad: 'ধন্যবাদ', sorry: 'সরি',
    please: 'প্লিজ', ha: 'হ্যাঁ', hae: 'হ্যাঁ', hya: 'হ্যাঁ', na: 'না', nai: 'নাই', nei: 'নেই',
    ar: 'আর', r: 'আর', ebong: 'এবং', othoba: 'অথবা', ba: 'বা', kintu: 'কিন্তু', tobe: 'তবে',
    jodi: 'যদি', zodi: 'যদি', tahole: 'তাহলে', taile: 'তাইলে', karon: 'কারণ', jonno: 'জন্য',
    jonne: 'জন্যে', theke: 'থেকে', diye: 'দিয়ে', niye: 'নিয়ে', kore: 'করে', hoye: 'হয়ে',
    giye: 'গিয়ে', eshe: 'এসে', ese: 'এসে', dekhe: 'দেখে', shune: 'শুনে', bole: 'বলে',
    jabo: 'যাবো', jabe: 'যাবে', jao: 'যাও', jai: 'যাই', jachhi: 'যাচ্ছি', jacchi: 'যাচ্ছি', jachho: 'যাচ্ছো', jaccho: 'যাচ্ছো', jachhe: 'যাচ্ছে',
    ashbo: 'আসবো', asbo: 'আসবো', ashbe: 'আসবে', asho: 'আসো', aso: 'আসো', ashi: 'আসি',
    ashchi: 'আসছি', aschi: 'আসছি', korbo: 'করবো', korbe: 'করবে', koro: 'করো', kori: 'করি',
    korchi: 'করছি', korcho: 'করছো', korche: 'করছে', korlam: 'করলাম', korle: 'করলে',
    bolbo: 'বলবো', bolbe: 'বলবে', bolo: 'বলো', boli: 'বলি', bolchi: 'বলছি', bolcho: 'বলছো',
    bolche: 'বলছে', bollam: 'বললাম', bolle: 'বললে', dekhbo: 'দেখবো', dekho: 'দেখো',
    dekhi: 'দেখি', dekhchi: 'দেখছি', dekhcho: 'দেখছো', dekhlam: 'দেখলাম', dekhle: 'দেখলে',
    shunbo: 'শুনবো', shuno: 'শুনো', shunchi: 'শুনছি', suno: 'শুনো', jani: 'জানি', zani: 'জানি',
    jano: 'জানো', jane: 'জানে', janbo: 'জানবো', janlam: 'জানলাম', bujhi: 'বুঝি', bujho: 'বুঝো',
    bujhlam: 'বুঝলাম', bujhle: 'বুঝলে', bujhchi: 'বুঝছি', chai: 'চাই', chao: 'চাও', chay: 'চায়',
    chaile: 'চাইলে', lagbe: 'লাগবে', lagbo: 'লাগবো', lage: 'লাগে', lagche: 'লাগছে',
    parbo: 'পারবো', parbe: 'পারবে', pari: 'পারি', paro: 'পারো', pare: 'পারে', parlam: 'পারলাম',
    parchi: 'পারছি', khachhi: 'খাচ্ছি', khacchi: 'খাচ্ছি', khachho: 'খাচ্ছো', ghumabo: 'ঘুমাবো',
    ghumiye: 'ঘুমিয়ে', uthbo: 'উঠবো', uthlam: 'উঠলাম', uthe: 'উঠে', bosho: 'বসো', boso: 'বসো',
    daraw: 'দাঁড়াও', darau: 'দাঁড়াও', cholo: 'চলো', colo: 'চলো', cholche: 'চলছে', colche: 'চলছে',
    cholbe: 'চলবে', thakbo: 'থাকবো', thakbe: 'থাকবে', thako: 'থাকো', thaki: 'থাকি',
    thakchi: 'থাকছি', thakle: 'থাকলে', thaklam: 'থাকলাম', dao: 'দাও', dau: 'দাও', dibo: 'দিবো',
    dibe: 'দিবে', diyo: 'দিও', diyecho: 'দিয়েছো', diyechi: 'দিয়েছি', nao: 'নাও', nau: 'নাও',
    nibo: 'নিবো', nibe: 'নিবে', niyo: 'নিও', rakho: 'রাখো', rakhbo: 'রাখবো', rekhe: 'রেখে',
    pathao: 'পাঠাও', pathabo: 'পাঠাবো', pathiye: 'পাঠিয়ে', pathacchi: 'পাঠাচ্ছি',
    khub: 'খুব', onek: 'অনেক', beshi: 'বেশি', besi: 'বেশি', kom: 'কম', ektu: 'একটু',
    ekta: 'একটা', duita: 'দুইটা', tinta: 'তিনটা', shob: 'সব', sob: 'সব', shobai: 'সবাই',
    sobai: 'সবাই', shudhu: 'শুধু', sudhu: 'শুধু', o: 'ও', to: 'তো', tai: 'তাই', ta: 'তা',
    eta: 'এটা', oita: 'ওইটা', sheta: 'সেটা', seta: 'সেটা', egulo: 'এগুলো', ogulo: 'ওগুলো',
    ekhane: 'এখানে', okhane: 'ওখানে', shekhane: 'সেখানে', sekhane: 'সেখানে', kache: 'কাছে',
    dure: 'দূরে', upore: 'উপরে', niche: 'নিচে', vitore: 'ভিতরে', bhitore: 'ভিতরে',
    baire: 'বাইরে', shamne: 'সামনে', samne: 'সামনে', pichone: 'পিছনে', majhe: 'মাঝে',
    sathe: 'সাথে', shathe: 'সাথে', ekshathe: 'একসাথে', eksathe: 'একসাথে', e: 'এ', chara: 'ছাড়া', moto: 'মতো', motoi: 'মতোই', motoon: 'মতন',
    bangla: 'বাংলা', banglay: 'বাংলায়', bangladesh: 'বাংলাদেশ', dhaka: 'ঢাকা',
    banglish: 'বাংলিশ', ingreji: 'ইংরেজি', english: 'ইংরেজি', bhalobasha: 'ভালোবাসা',
    valobasha: 'ভালোবাসা', valobashi: 'ভালোবাসি', bhalobashi: 'ভালোবাসি', valoasi: 'ভালো আছি',
    shundor: 'সুন্দর', sundor: 'সুন্দর', sundar: 'সুন্দর', boro: 'বড়', choto: 'ছোট', chhoto: 'ছোট',
    lomba: 'লম্বা', notun: 'নতুন', purano: 'পুরানো', purono: 'পুরোনো', gorom: 'গরম',
    thanda: 'ঠান্ডা', brishti: 'বৃষ্টি', bristi: 'বৃষ্টি', rod: 'রোদ', batash: 'বাতাস', batas: 'বাতাস',
    shomoy: 'সময়', somoy: 'সময়', bochor: 'বছর', mash: 'মাস', mas: 'মাস', shoptaho: 'সপ্তাহ',
    soptaho: 'সপ্তাহ', ghonta: 'ঘণ্টা', minute: 'মিনিট', second: 'সেকেন্ড',
    phone: 'ফোন', mobile: 'মোবাইল', computer: 'কম্পিউটার', internet: 'ইন্টারনেট',
    facebook: 'ফেসবুক', youtube: 'ইউটিউব', google: 'গুগল', whatsapp: 'হোয়াটসঅ্যাপ',
    message: 'মেসেজ', call: 'কল', video: 'ভিডিও', chobi: 'ছবি', chhobi: 'ছবি', gaan: 'গান',
    gan: 'গান', boi: 'বই', lekha: 'লেখা', likha: 'লেখা', likhbo: 'লিখবো', likho: 'লিখো',
    likhchi: 'লিখছি', porbo: 'পড়বো', poro: 'পড়ো', porchi: 'পড়ছি', pora: 'পড়া',
    porashona: 'পড়াশোনা', porashuna: 'পড়াশুনা', exam: 'পরীক্ষা', porikkha: 'পরীক্ষা',
    result: 'রেজাল্ট', class: 'ক্লাস', student: 'ছাত্র', teacher: 'শিক্ষক', shikkhok: 'শিক্ষক',
    doctor: 'ডাক্তার', daktar: 'ডাক্তার', oshudh: 'ওষুধ', osudh: 'ওষুধ', shorir: 'শরীর',
    sorir: 'শরীর', matha: 'মাথা', pet: 'পেট', haat: 'হাত', hat: 'হাত', paa: 'পা',
    chokh: 'চোখ', mukh: 'মুখ', kan: 'কান', nak: 'নাক', mon: 'মন', pran: 'প্রাণ',
    jibon: 'জীবন', jibone: 'জীবনে', duniya: 'দুনিয়া', prithibi: 'পৃথিবী', akash: 'আকাশ',
    mati: 'মাটি', gach: 'গাছ', ful: 'ফুল', phul: 'ফুল', nodi: 'নদী', shagor: 'সাগর',
    pahar: 'পাহাড়', gram: 'গ্রাম', shohor: 'শহর', sohor: 'শহর', rasta: 'রাস্তা',
    bazar: 'বাজার', dokan: 'দোকান', market: 'মার্কেট', gari: 'গাড়ি', bus: 'বাস',
    train: 'ট্রেন', rickshaw: 'রিকশা', riksha: 'রিকশা', cycle: 'সাইকেল',
    deri: 'দেরি', taratari: 'তাড়াতাড়ি', aste: 'আস্তে', dhire: 'ধীরে', jore: 'জোরে',
    ekbare: 'একবারে', abar: 'আবার', kokhono: 'কখনো', 
    protidin: 'প্রতিদিন', roj: 'রোজ', shobshomoy: 'সবসময়', sabsomoy: 'সবসময়',
    obosshoi: 'অবশ্যই', obossoi: 'অবশ্যই', hoyto: 'হয়তো', mone: 'মনে', monehoy: 'মনে হয়',
    ashole: 'আসলে', asole: 'আসলে', sotti: 'সত্যি', mittha: 'মিথ্যা', thik: 'ঠিক',
    thikache: 'ঠিক আছে', bhul: 'ভুল', vul: 'ভুল', somossa: 'সমস্যা', somossya: 'সমস্যা',
    shomossa: 'সমস্যা', upay: 'উপায়', bebostha: 'ব্যবস্থা', byabostha: 'ব্যবস্থা',
    dorkar: 'দরকার', proyojon: 'প্রয়োজন', iccha: 'ইচ্ছা', issa: 'ইচ্ছা', asha: 'আশা',
    bhoy: 'ভয়', voy: 'ভয়', raag: 'রাগ', rag: 'রাগ', khushi: 'খুশি', khusi: 'খুশি',
    dukkho: 'দুঃখ', dukho: 'দুঃখ', koshto: 'কষ্ট', kosto: 'কষ্ট', shanti: 'শান্তি',
    santi: 'শান্তি', juddho: 'যুদ্ধ', judho: 'যুদ্ধ', allah: 'আল্লাহ', inshallah: 'ইনশাআল্লাহ',
    alhamdulillah: 'আলহামদুলিল্লাহ', mashallah: 'মাশাআল্লাহ', salam: 'সালাম',
    assalamualaikum: 'আসসালামু আলাইকুম', shubho: 'শুভ', subho: 'শুভ', jonmodin: 'জন্মদিন',
    eid: 'ঈদ', mubarak: 'মোবারক', notunbochor: 'নতুন বছর', hello: 'হ্যালো', hi: 'হাই',
    bye: 'বাই', dekha: 'দেখা', hobe2: 'হবে', aij: 'আইজ', ekhon2: 'এখন',
    kire: 'কিরে',  bal: 'বাল', faltu: 'ফালতু', pagol: 'পাগল',
    buddhi: 'বুদ্ধি', buddhi2: 'বুদ্ধি', matha2: 'মাথা', goru: 'গরু', chagol: 'ছাগল',
    murgi: 'মুরগি', dim: 'ডিম', dudh: 'দুধ', misti: 'মিষ্টি', mishti: 'মিষ্টি',
    jhal: 'ঝাল', tok: 'টক', nun: 'নুন', lobon: 'লবণ', tel: 'তেল', chini: 'চিনি',
    aam: 'আম', kola: 'কলা', apel: 'আপেল', komla: 'কমলা', lebu: 'লেবু',
    shobji: 'সবজি', sobji: 'সবজি', alu: 'আলু', peyaj: 'পেঁয়াজ', rosun: 'রসুন',
    morich: 'মরিচ', ada: 'আদা', holud: 'হলুদ', kapor: 'কাপড়', jama: 'জামা',
    pant: 'প্যান্ট', juta: 'জুতা', ghori: 'ঘড়ি', chosma: 'চশমা', bag: 'ব্যাগ',
    kolom: 'কলম', khata: 'খাতা', kagoj: 'কাগজ', chithi: 'চিঠি', golpo: 'গল্প',
    kobita: 'কবিতা', natok: 'নাটক', cinema: 'সিনেমা', khela: 'খেলা', khelbo: 'খেলবো',
    cricket: 'ক্রিকেট', football: 'ফুটবল', team: 'টিম', match: 'ম্যাচ', jitbo: 'জিতবো',
    harbo: 'হারবো', jitechi: 'জিতেছি', herechi: 'হেরেছি'
  };
  var SUFFIXES = [
    ['chilam', 'ছিলাম'], ['chile', 'ছিলে'], ['chilo', 'ছিল'], ['chilen', 'ছিলেন'],
    ['techi', 'তেছি'], ['techo', 'তেছো'], ['teche', 'তেছে'],
    ['chi', 'ছি'], ['cho', 'ছো'], ['che', 'ছে'], ['chis', 'ছিস'],
    ['gulo', 'গুলো'], ['gula', 'গুলা'], ['derke', 'দেরকে'], ['der', 'দের'],
    ['khana', 'খানা'], ['tuku', 'টুকু'], ['lam', 'লাম'], ['len', 'লেন'],
    ['bo', 'বো'], ['be', 'বে'], ['bi', 'বি'], ['le', 'লে'], ['lo', 'লো'],
    ['ke', 'কে'], ['te', 'তে'], ['ta', 'টা'], ['ti', 'টি']
  ];

  function banglishNormalize(w) {
    var s = w.toLowerCase();
    s = s.replace(/chh/g, 'ch').replace(/ch/g, 'c').replace(/c(?=[aou])/g, 'c');
    s = s.replace(/v/g, 'bh').replace(/aa/g, 'a').replace(/ee/g, 'i');
    s = s.replace(/^z/, 'j').replace(/z/g, 'j');
    s = s.replace(/oi/g, 'OI').replace(/ou/g, 'OU');
    if (/[^aeiou]o$/.test(s) && s.length > 3) s = s.slice(0, -1) + 'O';
    return s;
  }
  function banglishWord(w) {
    if (!w) return w;
    var lower = w.toLowerCase();
    if (DICT[lower]) return DICT[lower];
    for (var i = 0; i < SUFFIXES.length; i++) {
      var suf = SUFFIXES[i][0];
      if (lower.length > suf.length + 1 && lower.slice(-suf.length) === suf) {
        var stem = lower.slice(0, -suf.length);
        var stemBn = DICT[stem] || avroConvert(banglishNormalize(stem));
        return stemBn + SUFFIXES[i][1];
      }
    }
    return avroConvert(banglishNormalize(lower));
  }
  function banglishConvert(text) {
    return text.replace(/[A-Za-z]+/g, function (w) { return banglishWord(w); });
  }

  var api = {
    avroConvert: avroConvert,
    bijoyConvert: bijoyConvert,
    BijoyEngine: BijoyEngine,
    BIJOY: BIJOY,
    banglishWord: banglishWord,
    banglishConvert: banglishConvert
  };
  root.BanglaType = api;
  if (typeof module !== 'undefined' && module.exports) module.exports = api;
})(typeof window !== 'undefined' ? window : globalThis);
