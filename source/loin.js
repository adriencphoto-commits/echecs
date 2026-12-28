/* ============================================================
   CHACUN SON TOUR, UN COUP PAR JOUR
   Pas de serveur : toute la partie tient dans un lien envoyé par
   message. Chaque téléphone garde sa copie dans `gueridon-loin`.
   Une partie : { id, jeu, camp, coups, delai (jours), fin (heure
   limite de celui qui doit jouer, 0 tant que rien n'est envoyé),
   end ([raison, gagnant] ou null), nom, envoye, vu, date }.
   Le lien : #loin=1.<jeu><délai><camp de l'auteur>.<id>.<heure>.<prénom>.<fin>.<coups>.<contrôle>
   ============================================================ */
const Lien = (() => {
  const A = 'ABCDEFGHIJKLMNOPQRSTUVWXYZabcdefghijklmnopqrstuvwxyz0123456789-+', J = ['echecs', 'dames', 'quatre', 'chicane'], a = n => A[n], n = c => A.indexOf(c), ABC = 'abcdefgh', PR = 'nbrq';
  // un coup d'échecs ou de chicane prend deux signes, un jeton un seul, un coup de dames un par case plus un
  const met = {
    echecs: L => L.map(c => a(ABC.indexOf(c[0]) + 8 * (c[1] - 1)) + a(ABC.indexOf(c[2]) + 8 * (c[3] - 1)) + (c[4] ? '!' + PR.indexOf(c[4]) : '')).join(''),
    quatre: L => L.join(''),
    dames: L => L.map(c => { const x = c.includes('x'), q = c.split(/[-x]/); return a(q.length + (x ? 32 : 0)) + q.map(s => a(+s)).join(''); }).join(''),
    chicane: L => L.map(c => { const v = 'abcdefghi'.indexOf(c[0]) + 9 * (c[1] - 1) + 81 * ' hv'.indexOf(c[2] || ' '); return a(v >> 6) + a(v & 63); }).join('')
  };
  const lit = {
    echecs: s => (s.match(/..(![0-3])?/g) || []).map(c => { const k = q => ABC[q & 7] + ((q >> 3) + 1); return k(n(c[0])) + k(n(c[1])) + (c[3] ? PR[c[3]] : ''); }),
    quatre: s => s.split(''),
    dames: s => { const L = []; for (let i = 0; i < s.length;) { const q = n(s[i++]), k = q & 31; if (k < 2) return null; L.push(s.slice(i, i += k).split('').map(n).join(q & 32 ? 'x' : '-')); } return L; },
    chicane: s => (s.match(/../g) || []).map(c => { const v = n(c[0]) * 64 + n(c[1]), q = v % 81; return 'abcdefghi'[q % 9] + ((q / 9 | 0) + 1) + ['', 'h', 'v'][v / 81 | 0]; })
  };
  const octets = s => { const b = new TextEncoder().encode(s); return Array.from(b, x => x.toString(16).padStart(2, '0')).join(''); }, texte = s => new TextDecoder().decode(new Uint8Array((s.match(/../g) || []).map(x => parseInt(x, 16))));
  const somme = s => { let h = 5381; for (let i = 0; i < s.length; i++) h = (h * 33 ^ s.charCodeAt(i)) >>> 0; return (h % 46656).toString(36).padStart(3, '0'); }; // un lien coupé en route se voit
  return {
    ecrire(R, moi) { const e = R.end && (R.end[0] === 'temps' || R.end[0] === 'abandon') ? R.end[0][0] + R.end[1] : '', s = ['1', '' + J.indexOf(R.jeu) + R.delai + R.camp, R.id, Math.round(R.fin / 60000).toString(36), octets(moi), e, met[R.jeu](R.coups)].join('.'); return s + '.' + somme(s); },
    lire(t) { // rend la partie vue par son auteur, ou null
      try {
        t = decodeURIComponent(t); const k = t.lastIndexOf('.'), s = t.slice(0, k), p = s.split('.'); if (p[0] !== '1' || p.length !== 7 || somme(s) !== t.slice(k + 1) || !/^[0-3][13][01]$/.test(p[1]) || !/^[a-z0-9]{8}$/.test(p[2]) || !/^([ta][01])?$/.test(p[5])) return null;
        const jeu = J[p[1][0]], coups = lit[jeu](p[6]); if (!coups || coups.length > 600) return null; const fin = parseInt(p[3], 36) * 60000; if (!Number.isFinite(fin)) return null;
        return { id: p[2], jeu, delai: +p[1][1], camp: +p[1][2], coups, fin, nom: Id.propre({ nom: texte(p[4]) }).nom, end: p[5] ? [p[5][0] === 't' ? 'temps' : 'abandon', +p[5][1]] : null };
      } catch (e) { return null; }
    }
  };
})();
const JOUR = 864e5, NOMS_JEUX = { echecs: 'Échecs', dames: 'Dames', quatre: 'Quatre à la suite', chicane: 'Chicane' }, AUX_JEUX = { echecs: 'aux échecs', dames: 'aux dames', quatre: 'au quatre à la suite', chicane: 'à la chicane' };
const casqueSeul = /OculusBrowser|Quest|PicoBrowser/i.test(navigator.userAgent); // ce mode est fait pour le téléphone
const Loin = {
  CLE: 'gueridon-loin', t: 0, montre: false, form: false,
  /* ---------- les parties gardées sur ce téléphone ---------- */
  tout() { const L = relis(this.CLE), now = Date.now(); return (Array.isArray(L) ? L : []).filter(r => r && r.id && NOMS_JEUX[r.jeu] && Array.isArray(r.coups) && !(r.end && r.envoye && now - r.date > 7 * JOUR)); },
  lire(id) { return this.tout().find(r => r.id === id) || null; },
  ecrire(R) { R.date = Date.now(); const L = this.tout().filter(r => r.id !== R.id); L.unshift(R); garde(this.CLE, L.slice(0, 40)); shown = ''; return R; },
  oter(id) { garde(this.CLE, this.tout().filter(r => r.id !== id)); },
  get R() { return partie.loin ? this.lire(partie.loin) : null; },
  aMoi: R => !R.end && (R.coups.length & 1) === R.camp,
  nom: (R, min) => R && R.nom || (min ? 'ton ami' : 'Ton ami'),
  de: (R, min = 1) => { const n = Loin.nom(R, min); return (/^[aeiouyhàâéèêëîïôù]/i.test(n) ? 'd’' : 'de ') + n; },
  duree(ms) { if (ms <= 0) return 'dépassé'; const m = Math.ceil(ms / 60000), h = Math.floor(m / 60); return h >= 48 ? Math.floor(h / 24) + ' jours' : h >= 1 ? h + ' h' : m + ' min'; },
  delai: R => R.delai === 1 ? '24 h' : '3 jours',
  tard: R => !R.end && R.envoye && R.fin > 0 && Date.now() > R.fin,
  etat(R) {
    if (!R.envoye) return R.coups.length ? 'Ton coup est à envoyer' : 'Invitation à envoyer';
    if (R.end) return R.end[1] < 0 ? 'Partie nulle' : R.end[1] === R.camp ? 'Gagné' : 'Perdu';
    if (this.aMoi(R)) return !R.fin ? 'À toi de commencer' : this.tard(R) ? 'À toi, délai dépassé' : 'À toi, encore ' + this.duree(R.fin - Date.now());
    return this.tard(R) ? 'Délai dépassé, à toi de choisir' : `${this.nom(R)} doit jouer, encore ` + this.duree(R.fin - Date.now());
  },
  temps(c) { const R = this.R; if (!R || partie.etat !== 'jeu' || partie.j.trait !== c) return ''; if (c !== R.camp && !R.envoye) return 'à envoyer'; return R.fin ? this.duree(R.fin - Date.now()) : 'à jouer'; },
  /* ---------- ouvrir, jouer, finir ---------- */
  creer(jeu, camp, delai, nom = '') { const id = Array.from(crypto.getRandomValues(new Uint32Array(8)), x => (x % 36).toString(36)).join(''); this.ecrire({ id, jeu, camp, delai, coups: [], fin: 0, end: null, nom, envoye: camp === 0, vu: 0 }); this.ouvrir(id); },
  ouvrir(id) {
    const R = this.lire(id); if (!R) return; if (state === 'revue') revue.fermer(); clearTimeout(finir.h); Qu.finFilm(); penser.pret = null; carnet.aides = carnet.retours = 0; revue.data = null;
    const neuf1 = R.vu < R.coups.length && ((R.coups.length - 1) & 1) !== R.camp, C = neuf1 ? R.coups.slice(0, -1) : R.coups; // le coup reçu se joue sous tes yeux
    if (!charger({ jeu: R.jeu, coups: C, camp: R.camp, t: [0, 0], base: 0, inc: 0, loin: id })) { this.oter(id); montrerDemo(); drawDom(); return demander('Partie illisible', 'Demande à ton ami de renvoyer son lien.', [['D’accord', () => drawDom()]]); }
    vue = 'loin'; this.reveil(); play(true); if (!neuf1 && !R.end && this.aMoi(R)) say('À toi de jouer', R.coups.length ? '' : tuCommences(), 1.8);
  },
  reveil() { this.t = 0; this.montre = false; },
  note() { // appelé après chaque coup posé sur la table
    const R = this.R, P = partie; if (!R) return; if (P.coups.length > R.coups.length) { R.coups = P.coups.slice(); R.envoye = false; R.vu = R.coups.length; this.ecrire(R); this.reveil(); } else if (P.coups.length === R.coups.length && R.vu < R.coups.length) { R.vu = R.coups.length; this.ecrire(R); this.reveil(); }
  },
  peutReprendre() { const R = this.R; return !!R && !R.envoye && !R.end && partie.etat === 'jeu' && R.coups.length > 0 && !this.aMoi(R) && partie.coups.length === R.coups.length; },
  recule() { const R = this.R; if (!R) return; R.coups = partie.coups.slice(); R.vu = R.coups.length; R.envoye = true; this.ecrire(R); this.reveil(); },
  fini(raison, gagnant) { const R = this.R; if (!R || R.end) return; R.end = [raison, gagnant]; if (raison === 'abandon' || raison === 'temps') R.envoye = false; this.ecrire(R); },
  // à chaque image : le coup de l'ami, une fin reçue, ou la question d'envoi
  tic(dt) {
    if (!partie.loin || state !== 'jeu' || choix || partie.etat !== 'jeu') return; if (cine.on || gants.occupe || Qu.vide > 0 || dames() && Da.route) { this.t = 0; return; } this.t += dt; if (this.t < 0.8) return; const R = this.R, P = partie; if (!R) return;
    if (P.coups.length < R.coups.length) { this.t = 0; const m = P.j.lire(R.coups[P.coups.length]); if (permis(m)) jouerGant(m); return; }
    if (this.t < 1.3 || P.j.fin()) return; if (R.end) return finir(...R.end); if (!this.aMoi(R) && !this.montre) { this.montre = true; this.demande(); }
  },
  demande() {
    const R = this.R; if (!R) return; const n = this.nom(R, 1), rien = () => drawDom();
    if (!R.envoye) { const inv = !R.coups.length; return demander(inv ? 'Envoie l’invitation' : 'Coup joué', inv ? `Ton ami joue le premier coup. Il aura ${this.delai(R)}.` : `Envoie-le à ${n}, qui aura ${this.delai(R)} pour répondre.`, [['Envoyer', () => this.envoyer()], inv ? ['Plus tard', rien] : ['Reprendre', () => defaire()]]); }
    if (this.tard(R)) return demander('Délai dépassé', `${this.nom(R)} n’a pas joué à temps. À toi de choisir.`, [['Gagner la partie', () => { if (state === 'menu') state = 'jeu'; finir('temps', R.camp); drawDom(); }], ['Accorder un jour', () => { const Q = this.R; Q.fin = Date.now() + JOUR; this.ecrire(Q); this.envoyer(); }]]);
    demander('Au tour ' + this.de(R), `Il lui reste ${this.duree(R.fin - Date.now())}. Tu recevras son lien par message.`, [['Voir le plateau', rien], ['Renvoyer le lien', () => this.envoyer()]]);
  },
  /* ---------- le lien ---------- */
  adresse(R) { return location.href.split(/[?#]/)[0] + '#loin=' + Lien.ecrire(R, Id.moi.nom); },
  async envoyer() {
    const R = this.R; if (!R) return; const premier = !R.envoye; if (premier && !R.end) R.fin = Date.now() + R.delai * JOUR; const url = this.adresse(R), nj = NOMS_JEUX[R.jeu], text = R.end ? `${nj} : la partie est finie, regarde.` : !R.coups.length ? `${nj} : une partie, un coup quand tu peux ? À toi de commencer.` : R.coups.length === 1 ? `${nj} : une partie, un coup quand tu peux ? J’ai joué, à toi.` : `${nj} : j’ai joué, à toi. Tu as ${this.duree(R.fin - Date.now())}.`;
    let ok = false, copie = false; if (navigator.share) try { await navigator.share({ text, url }); ok = true; } catch (e) { if (e.name === 'AbortError') { drawDom(); if (premier) this.reveil(); return; } }
    if (!ok) try { await navigator.clipboard.writeText(text + ' ' + url); ok = copie = true; } catch (e) { }
    if (ok) { const Q = this.lire(R.id); if (Q && Q.coups.length === R.coups.length) { Q.fin = R.fin; Q.envoye = true; this.ecrire(Q); } this.montre = true; drawDom(); demander(copie ? 'Lien copié' : 'C’est parti', copie ? 'Colle-le dans un message à ' + this.nom(R, 1) + '.' : R.end ? 'Ton ami verra la fin de la partie.' : `Le lien de réponse arrivera dans vos messages.`, [['Mes parties', () => { vue = 'loin'; home(); }], ['Rester ici', () => drawDom()]]); return; }
    demander('Copie ce lien', '', [['Fermer', () => { this.montre = true; drawDom(); }]]); const i = document.createElement('input'); i.readOnly = true; i.value = url; i.setAttribute('aria-label', 'Lien de la partie'); i.style.cssText = 'width:100%;font:inherit;user-select:text;-webkit-user-select:text'; i.oncopy = () => { const Q = this.lire(R.id); if (Q) { Q.fin = R.fin; Q.envoye = true; this.ecrire(Q); } }; $('c-sous').hidden = false; $('c-sous').replaceChildren(i); i.onfocus = () => i.select();
  },
  recevoir(t) {
    const L = Lien.lire(t), ok = [['D’accord', () => drawDom()]]; if (!L) return demander('Lien incomplet', 'Demande à ton ami de le renvoyer, ou recharge la page.', ok);
    { const g = cfg.jeu, c = partie.camp; let bon = true; cfg.jeu = L.jeu; partie.camp = 0; const j = neuf(); for (const x of L.coups) { const m = FORME[L.jeu].test(x) && !j.fin() ? j.lire(x) : null; if (!permis(m)) { bon = false; break; } j.jouer(m); } const f = bon && j.fin(); if (f && !L.end) L.end = [f, gagnee(f) ? j.trait ^ 1 : -1]; cfg.jeu = g; partie.camp = c; if (!bon) return demander('Lien illisible', 'Un coup de cette partie n’est pas permis.', ok); }
    let R = this.lire(L.id), vieux = false; const debut = (a, b) => b.every((x, i) => a[i] === x), inconnu = !R;
    if (!R) R = this.ecrire({ id: L.id, jeu: L.jeu, camp: L.camp ^ 1, delai: L.delai, coups: L.coups, fin: L.fin, end: L.end, nom: L.nom, envoye: true, vu: Math.max(0, L.coups.length - 1) });
    else if (L.camp === R.camp) vieux = R.coups.length > L.coups.length; // mon propre lien, rouvert depuis la conversation
    else {
      const suite = L.coups.length >= R.coups.length && debut(L.coups, R.coups), avant = L.coups.length < R.coups.length && debut(R.coups, L.coups); if (!suite && !avant) return demander('Ce lien ne correspond pas', 'Les coups ne sont pas ceux de ta partie. Ta version est gardée.', [['Voir ma partie', () => this.ouvrir(R.id)]]);
      if (L.nom) R.nom = L.nom; const horsJeu = L.end && ['temps', 'abandon'].includes(L.end[0]);
      if (!R.end && (suite && (L.coups.length > R.coups.length || L.end) || horsJeu && L.coups.length >= R.coups.length - 1)) Object.assign(R, { coups: L.coups, fin: L.fin, end: L.end, envoye: true, vu: Math.min(R.vu, L.coups.length) }); else if (suite && L.fin > R.fin && this.aMoi(R)) R.fin = L.fin; else vieux = avant; this.ecrire(R);
    }
    const n = this.nom(R), moi = this.aMoi(R), camp = quatre2(R.jeu) ? '' : R.camp ? 'Tu as les noirs. ' : 'Tu as les blancs. ', reste = R.fin ? this.tard(R) ? 'Le délai est dépassé, mais tu peux encore jouer.' : `Tu as encore ${this.duree(R.fin - Date.now())}.` : '';
    const voir = () => { snd.init(); this.ouvrir(R.id); }, L2 = [[moi && R.coups.length ? 'Voir son coup' : moi ? 'Commencer' : 'Voir la partie', voir]];
    if (inconnu && R.coups.length > 1 && !R.end) L2.push(['Je suis l’autre joueur', () => { Object.assign(R, { camp: R.camp ^ 1, nom: '', vu: R.coups.length }); this.ecrire(R); voir(); }]);
    demander(R.end ? 'Partie finie' : vieux ? 'Un lien plus ancien' : inconnu && R.coups.length < 2 ? `${n} t’invite ${AUX_JEUX[R.jeu]}` : moi ? 'À toi de jouer' : 'Au tour ' + this.de(R), R.end ? `Contre ${this.nom(R, 1)}, ${AUX_JEUX[R.jeu]}.` : vieux ? 'La partie a avancé depuis. Voici la version à jour.' : moi ? camp + reste : 'Tu as déjà joué, la réponse arrivera par message.', L2);
  },
  /* ---------- le menu ---------- */
  dom(e) {
    document.body.classList.toggle('loin', !!partie.loin);
    const T = this.tout(), n = T.filter(r => this.aMoi(r) || !r.envoye).length; $('v-loin').hidden = casqueSeul || cadre; $('m-loin').textContent = T.length ? n ? `${n} partie${n > 1 ? 's' : ''} où c’est à toi` : `${T.length} partie${T.length > 1 ? 's' : ''} en cours` : 'un coup quand tu peux, par message'; if (T.length && !n && T.every(r => r.end)) $('m-loin').textContent = 'un coup quand tu peux, par message';
    $('v-loin').classList.toggle('premier', n > 0);
    if (e === 'loin') {
      const vives = T.some(r => !r.end || !r.envoye); $('l-neuve').hidden = !vives || this.form; $('l-form').hidden = vives && !this.form;
      $('identite-loin').append($('identite')); $('o-loin').innerHTML = ['camp', 'delai'].map(k => segment(OPTIONS.find(o => o.k === k))).join(''); $('l-titre').textContent = 'Nouvelle partie ' + AUX_JEUX[cfg.jeu];
      const rang = r => r.end ? r.envoye ? 3 : 0 : !r.envoye ? 0 : this.aMoi(r) || this.tard(r) ? 1 : 2; $('l-liste').replaceChildren(...T.sort((a, b) => rang(a) - rang(b) || a.fin - b.fin).map(r => { const b = document.createElement('button'), t = document.createElement('b'), s = document.createElement('span'); b.type = 'button'; b.dataset.id = r.id; if (rang(r) < 2) b.className = 'premier'; t.textContent = NOMS_JEUX[r.jeu]; s.textContent = (r.nom && (this.aMoi(r) || r.end || !r.envoye || this.tard(r)) ? `Contre ${r.nom}. ` : '') + this.etat(r); b.append(t, s); b.onclick = () => { snd.init(); this.ouvrir(r.id); }; return b; })); $('l-liste').hidden = !T.length;
    } else if (e === 'duo') $('identite-duo').append($('identite'));
    const R = this.R, pause = !!R && e === 'pause'; $('l-envoi').hidden = !pause || this.aMoi(R) && !R.end; $('l-oter').hidden = !pause; if (R) { $('l-envoi').textContent = R.envoye ? 'Renvoyer le lien' : !R.coups.length ? 'Envoyer l’invitation' : 'Envoyer mon coup'; if (R.end && !R.envoye) $('l-envoi').textContent = 'Envoyer la fin de partie'; $('l-envoi').classList.toggle('fort', !R.envoye); }
    return pause && !R.envoye;
  }
};
const quatre2 = k => k === 'quatre', FORME = { quatre: /^[1-7]$/, chicane: /^[a-i][1-9][hv]?$/, dames: /^\d{1,2}(-\d{1,2}|(x\d{1,2})+)$/, echecs: /^[a-h][1-8][a-h][1-8][nbrq]?$/ };
