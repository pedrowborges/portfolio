/*
  Playground shots — one entry per piece shown on the infinite canvas.

  To add a shot: put the image in assets/playground/ and add an entry here.
    src     path to the image (jpg, png, webp, gif or svg)
    ratio   width / height of the image, e.g. "4/3" (keeps the layout steady while images load)
    width   optional: the image's real width in pixels; the close-up view won't blow it up much past this
    title   project or shot name
    year    optional: when it was made
    type    what it is: UI, Branding, Illustration, Motion…
    tools   optional, e.g. "Figma, After Effects"
    source  "Dribbble" or "Behance"
    url     link to the shot or project (falls back to the profile when empty)

  Type was guessed from each title — correct it where needed. Year and tools are left blank.
*/
window.PLAYGROUND_PROFILES = {
  Dribbble: 'https://dribbble.com/pedrowborges',
  Behance: 'https://www.behance.net/pedrowborges',
};

(function () {
  const D = (file, title, type, url, width) => ({ src: 'assets/playground/' + file, ratio: '4/3', width: width || 800, title, type, source: 'Dribbble', url: 'https://dribbble.com/shots/' + url });
  const B = (file, title, type, url) => ({ src: 'assets/playground/' + file, ratio: '404/316', width: 404, title, type, source: 'Behance', url: 'https://www.behance.net/gallery/' + url });

  // Dribbble and Behance are interleaved so related pieces don't sit side by side.
  window.PLAYGROUND = [
    D('dribbble-orange-app.webp', 'Orange App', 'Desktop app', '10040856-Orange-App', 1600),
    B('behance-angrytaxis.png', 'Angrytaxis', 'UX/UI · App + website', '36921745/Angrytaxis-UXUI-App-Website'),
    D('dribbble-colour-coffee.gif', 'Colour Coffee', 'Branding', '4873359-Colour-Coffee'),
    B('behance-moura-mao-na-roda.png', 'Mão na Roda · Baterias Moura', 'Art direction · Website', '28837113/DASite-Mao-na-Roda-Baterias-Moura'),
    D('dribbble-scamboo-1.webp', 'Scamboo Illustration', 'Illustration', '4276962-Scamboo-Illustration'),
    B('behance-stepbox.png', 'Stepbox', 'UX/UI · App + website', '36238669/Stepbox-UXUI-App-Website'),
    D('dribbble-mencare-landing.gif', 'Mencare.club · Landing', 'Landing page', '4292819-Mencare-club-landing'),
    B('behance-vitarella-aprendi-com-ela.jpg', 'Aprendi com ela · Vitarella', 'Hotsite', '16795379/Hotsite-Aprendi-com-ela-Vitarella'),
    D('dribbble-hackathon360-kv-01.webp', 'Hackathon 360 · Key Visual #01', 'Key visual', '4271543-Hackathon-360-Key-Visual-01'),
    B('behance-tempo-e-dinheiro.jpg', 'Tempo é dinheiro', 'App', '15883571/App-Tempo-dinheiro'),
    D('dribbble-orange-app-layers.webp', 'Orange App · Layers', 'Desktop app', '10040840-Orange-App-layers', 1600),
    B('behance-copa-folha.png', 'Copa Folha · Folha de Pernambuco', 'Website', '28999477/Site-Copa-Folha-Folha-de-Pernambuco'),
    D('dribbble-hortalivre-app.webp', 'HortaLivre · Mobile App', 'Mobile app', '4265421-HortaLivre-Mobile-App'),
    B('behance-shopping-recife-caca-chocolate.jpg', 'Caça ao chocolate · Shopping Recife', 'App', '10869723/App-Caca-ao-chocolate-Shopping-Recife'),
    D('dribbble-colour-coffee-products.webp', 'Colour Coffee · Products', 'Packaging', '4873338-Colour-Coffee-Products'),
    B('behance-doetweet.png', 'DoeTweet · Cruz Vermelha Pernambuco', 'Campaign', '28844713/DoeTweet-Cruz-Vermelha-Pernambuco'),
    D('dribbble-scamboo-2.webp', 'Scamboo Illustration', 'Illustration', '4276958-Scamboo-Illustration'),
    B('behance-motorola-hackathon360.png', 'Motorola · Hackathon360', 'Event branding', '28842789/Motorola-Hackathon360'),
    D('dribbble-mencare-logo.webp', 'Mencare.club · Logo', 'Logo', '4292790-Mencare-club-logo'),
    B('behance-r2-power-ballet.png', 'R2 · Power Ballet', 'Website', '28841065/R2-Power-Ballet'),
    D('dribbble-hackathon360-kv-02.webp', 'Hackathon 360 · Key Visual #02', 'Key visual', '4271549-Hackathon-360-Key-Visual-02'),
    B('behance-vitarella-sempre-bom.jpg', 'É sempre bom · Vitarella', 'Hotsite', '16080937/Hotsite-E-sempre-bom-Vitarella'),
    D('dribbble-orange-app-2.webp', 'Orange App', 'Desktop app', '10040801-Orange-App', 1600),
    B('behance-um-brinde-a-amizade.jpg', 'Um brinde à amizade', 'Promotion', '15878777/Promocao-Um-brinde-a-amizade'),
    D('dribbble-hortalivre-landing.webp', 'HortaLivre · Landing', 'Landing page', '4265417-HortaLivre-Landing'),
    B('behance-moura-pai-foi-mal.png', 'Pai, foi mal pelo carro! · Baterias Moura', 'Art direction · Website', '28851367/DASite-Pai-foi-mal-pelo-carro-Baterias-Moura'),
    D('dribbble-scamboo-3.webp', 'Scamboo Illustration', 'Illustration', '4273274-Scamboo-Illustration'),
    B('behance-7pixel.jpg', '7pixel', 'Website', '15893895/Web-Site-7pixel'),
    D('dribbble-colour-coffee-brand.webp', 'Colour Coffee · Brand', 'Branding', '4873330-Colour-Coffee-Brand'),
    B('behance-shopping-recife-dia-das-maes.jpg', 'Dia das mães · Shopping Recife', 'Hotsite', '15880763/Hotsite-Dia-das-maes-Shopping-Recife'),
    D('dribbble-hackathon360-logo.webp', 'Hackathon 360 · Logo', 'Logo', '4271522-hackathon-360-Logo'),
    B('behance-universo-poligonado.jpg', 'Universo poligonado', 'Illustration', '15904579/Universo-poligonado-ilustracoes'),
    D('dribbble-mencare-logo-2.webp', 'Mencare.club · Logo', 'Logo', '4292777-Mencare-club-logo'),
    B('behance-hortalivre.png', 'Hortalivre', 'UX/UI · App + website', '36449377/Hortalivre-UXUI-App-Website'),
    D('dribbble-scamboo-4.webp', 'Scamboo Illustration', 'Illustration', '4273263-Scamboo-Illustration'),
    B('behance-scamboo.jpg', 'Scamboo', 'Illustration', '15881521/Scamboo-Projeto-pessoal-de-ilustracao'),
    D('dribbble-hortalivre-logo.webp', 'HortaLivre · Logo', 'Logo', '4265391-HortaLivre-Logo'),
  ];
})();
