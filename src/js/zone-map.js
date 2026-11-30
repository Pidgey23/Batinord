// Carte de la zone d'intervention (Leaflet + tuiles OpenStreetMap, sans clé).
// Leaflet n'est chargé que lorsque la carte approche de l'écran.
// Le fond sombre est obtenu par un filtre CSS sur les tuiles (voir pages.css).

const conteneur = document.querySelector('[data-carte]');

const TUILES = 'https://tile.openstreetmap.org/{z}/{x}/{y}.png';
const ATTRIBUTION = '&copy; <a href="https://www.openstreetmap.org/copyright">contributeurs OpenStreetMap</a>';

async function creerCarte() {
  const [{ default: L }] = await Promise.all([
    import('leaflet'),
    import('leaflet/dist/leaflet.css'),
  ]);

  const centre = [Number(conteneur.dataset.lat), Number(conteneur.dataset.lng)];
  const rayon = Number(conteneur.dataset.rayon);
  conteneur.replaceChildren();

  const carte = L.map(conteneur, {
    scrollWheelZoom: false, // la molette fait défiler la page, pas la carte
    attributionControl: true,
  });

  L.tileLayer(TUILES, { attribution: ATTRIBUTION, maxZoom: 18 }).addTo(carte);

  // Cercle de 40 km
  L.circle(centre, {
    radius: rayon,
    color: '#c7784a',
    weight: 2,
    dashArray: '6 6',
    fillColor: '#c7784a',
    fillOpacity: 0.08,
  }).addTo(carte);

  // Le dépôt
  const icone = L.divIcon({ className: 'marqueur-depot', html: '<span></span>', iconSize: [22, 22], iconAnchor: [11, 11] });
  L.marker(centre, { icon: icone, title: "Dépôt Bâti'Nord", alt: "Dépôt Bâti'Nord" })
    .addTo(carte)
    .bindPopup("<strong>Dépôt Bâti'Nord</strong><br>Chaussée de Willemeau, Tournai");

  // Emprise du cercle calculée sans projection (la carte n'a pas encore de vue)
  carte.fitBounds(L.latLng(centre).toBounds(rayon * 2), { padding: [12, 12] });

  // Recadre si la taille change (rotation du téléphone…)
  new ResizeObserver(() => carte.invalidateSize()).observe(conteneur);
}

if (conteneur) {
  const lancer = () => creerCarte().catch((erreur) => {
    console.error('Carte de zone :', erreur);
    conteneur.innerHTML = '<p class="carte__repli">La carte ne peut pas s\'afficher pour le moment. Nous intervenons à 40&nbsp;km autour de Tournai.</p>';
  });

  if ('IntersectionObserver' in window) {
    new IntersectionObserver(([e], obs) => {
      if (!e.isIntersecting) return;
      obs.disconnect();
      lancer();
    }, { rootMargin: '300px 0px' }).observe(conteneur);
  } else {
    lancer();
  }
}
