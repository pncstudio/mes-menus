// Raccourci iPhone « Remplir mon drive » : action « Exécuter JavaScript sur une page web », lancée depuis Partager dans Safari
// sur le site Leclerc Drive ouvert par Meals of the week (le code du foyer est après # dans l'adresse, jamais envoyé à Leclerc).
(async () => {
  const fin = t => (typeof completion === "function" ? completion(t) : console.log(t));
  try {
    const m = location.hash.match(/meals=([A-Za-z0-9]{24,64})/);
    const mag = location.pathname.match(/magasin-(\d+)-(\d+)/);
    if (!m || !mag) { fin("Ouvre le drive depuis Meals of the week (onglet Courses, « Remplir le drive », puis « Tout envoyer au panier Leclerc »), puis relance le raccourci."); return; }
    const S = "https://mes-menus-sync.billowing-math-c8b4.workers.dev/f/" + m[1];
    const f = await (await fetch(S)).json();
    const e = f.data && f.data.envoi;
    if (!e || !e.items || !e.items.length) { fin("Aucune liste envoyée : dans Meals of the week, touche « Tout envoyer au panier Leclerc »."); return; }
    const H = { "Content-Type": "application/x-www-form-urlencoded; charset=UTF-8", "X-Requested-With": "XMLHttpRequest", "zcwb": "ajax-manager" };
    for (const it of e.items) {
      const d = { eTypeAction: 1, iIdProduit: String(it.id), iQuantite: it.q, sNoPointLivraison: mag[2],
        objContexteProvenanceArticle: { eOrigine: 4, eTypePage: 26, eVue: 11, sInformationsComplementaires: "uni-2" } };
      // le site fixe la quantité (il n'ajoute pas) : relancer le raccourci ne double rien
      try { await fetch(`/magasin-${mag[1]}-${mag[2]}/panier.aspx?op=1`, { method: "POST", credentials: "include", headers: H, body: "d=" + encodeURIComponent(JSON.stringify(d)) }); } catch (x) {}
    }
    // contrôle sur le panier lui-même : quantités et total réels
    const p = await (await fetch(`/magasin-${mag[2]}/paniers?m=C`, { credentials: "include" })).json();
    const qte = {}; (p.elements || []).forEach(x => { qte[x.idProduit] = x.quantite; });
    const ok = e.items.filter(i => qte[i.id] === i.q), ko = e.items.filter(i => qte[i.id] !== i.q).map(i => i.n);
    const mine = new Set(e.items.map(i => i.id)), autres = (p.elements || []).filter(x => !mine.has(x.idProduit)).length;
    const n = typeof p.totalAPayer === "number" ? p.totalAPayer / 100 : NaN, tot = isNaN(n) ? "" : n.toFixed(2).replace(".", ",") + " €";
    // l'appli coche « Dans le drive » et prend le total réel du panier
    const now = Date.now(), dk = "drive:" + e.wk, drv = Object.assign({}, f.data[dk] || {});
    ok.forEach(i => { drv[i.k] = now; });
    const data = { [dk]: drv }, ts = { [dk]: now };
    if (!isNaN(n)) { data["drivetot:" + e.wk] = n; ts["drivetot:" + e.wk] = now; }
    await fetch(S, { method: "PUT", headers: { "content-type": "application/json" }, body: JSON.stringify({ data, ts }) });
    fin(`${ok.length} produit${ok.length > 1 ? "s" : ""} dans le panier${tot ? `, total ${tot}` : ""}.`
      + (ko.length ? `\nPas ajoutés (indisponibles ?) : ${ko.join(", ")}.` : "")
      + (autres ? `\n${autres} autre${autres > 1 ? "s" : ""} produit${autres > 1 ? "s" : ""} étai${autres > 1 ? "ent" : "t"} déjà dans le panier : vérifie-l${autres > 1 ? "es" : "e"}.` : "")
      + (e.manque && e.manque.length ? `\nÀ ajouter à la main : ${e.manque.join(", ")}.` : "")
      + "\nOuvre l'appli Leclerc Drive pour choisir le créneau et payer.");
  } catch (x) { fin("Le raccourci n'a pas pu remplir le panier : " + x.message + ". Vérifie que tu es connecté à Leclerc dans Safari."); }
})();
