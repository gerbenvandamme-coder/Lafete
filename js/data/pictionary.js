(function () {
  'use strict';
  const LG = window.LG = window.LG || {};
  LG.data = LG.data || {};

  /* Teken & Beeld uit: 8 thema's x 4 soorten opdrachten x 8 = 256 opdrachten.
     Alles is zowel te tekenen als uit te beelden. */
  LG.data.pictionary = {
    types: [
      { id: 'objecten', name: 'Objecten', icon: 'sab-voorwerpen' },
      { id: 'activiteiten', name: 'Activiteiten', icon: 'sab-sport' },
      { id: 'eigenschappen', name: 'Eigenschappen', icon: 'cat-psychologisch' },
      { id: 'personen', name: 'Personen', icon: 'rol-burger' }
    ],
    themes: [
      { id: 'dagelijks', name: 'Dagelijks leven', icon: 'cat-dagelijks', words: {
        objecten: ['Tandenborstel', 'Paraplu', 'Wekker', 'Sleutelbos', 'Strijkijzer', 'Stofzuiger', 'Bril', 'Kussen'],
        activiteiten: ['Tanden poetsen', 'Afwassen', 'Stofzuigen', 'Douchen', 'Veters strikken', 'Fietsen', 'Boodschappen doen', 'Uitslapen'],
        eigenschappen: ['Moe', 'Haastig', 'Slordig', 'Verlegen', 'Nieuwsgierig', 'Chagrijnig', 'Vergeetachtig', 'Netjes'],
        personen: ['Postbode', 'Kapper', 'Buschauffeur', 'Leraar', 'Babysit', 'Schoonmaker', 'Bakker', 'Buurvrouw']
      } },
      { id: 'feest', name: 'Feest', icon: 'lafete', words: {
        objecten: ['Ballon', 'Taart', 'Confetti', 'Discobal', 'Cadeau', 'Kaarsje', 'Microfoon', 'Feesthoed'],
        activiteiten: ['Dansen', 'Karaoke zingen', 'Kaarsjes uitblazen', 'Proosten', 'Cadeau uitpakken', 'Polonaise', 'Selfie nemen', 'Ballon opblazen'],
        eigenschappen: ['Dronken', 'Uitgelaten', 'Jarig', 'Feestelijk', 'Luidruchtig', 'Verrast', 'Gezellig', 'Brak'],
        personen: ['DJ', 'Ober', 'Uitsmijter', 'Goochelaar', 'Clown', 'Fotograaf', 'Bruid', 'Feestvarken']
      } },
      { id: 'natuur', name: 'Natuur', icon: 'sab-natuur', words: {
        objecten: ['Boom', 'Bloem', 'Paddenstoel', 'Regenboog', 'Vulkaan', 'Waterval', 'Schelp', 'Cactus'],
        activiteiten: ['Wandelen', 'Kamperen', 'Vissen', 'Bergbeklimmen', 'Tuinieren', 'Zwemmen in de zee', 'Sterren kijken', 'Kampvuur maken'],
        eigenschappen: ['Nat', 'Koud', 'Bevroren', 'Zonverbrand', 'Verdwaald', 'Modderig', 'Winderig', 'Stil'],
        personen: ['Boswachter', 'Boer', 'Visser', 'Imker', 'Tuinman', 'Weerman', 'Bergbeklimmer', 'Scout']
      } },
      { id: 'dieren', name: 'Dieren', icon: 'sab-dieren', words: {
        objecten: ['Olifant', 'Giraf', 'Pinguïn', 'Kangoeroe', 'Slang', 'Krokodil', 'Vlinder', 'Octopus'],
        activiteiten: ['Kwispelen', 'Vliegen', 'Graven', 'Brullen', 'Kruipen', 'Springen als een kikker', 'Een ei leggen', 'Winterslaap houden'],
        eigenschappen: ['Harig', 'Gestreept', 'Giftig', 'Traag', 'Gevaarlijk', 'Schattig', 'Wild', 'Stekelig'],
        personen: ['Dierenarts', 'Dierenverzorger', 'Cowboy', 'Herder', 'Jager', 'Circusdirecteur', 'Hondenuitlater', 'Duiker']
      } },
      { id: 'sport', name: 'Sport', icon: 'sab-sport', words: {
        objecten: ['Voetbal', 'Tennisracket', 'Fluitje', 'Medaille', 'Skateboard', 'Hoelahoep', 'Halter', 'Zwembril'],
        activiteiten: ['Voetballen', 'Skiën', 'Surfen', 'Bowlen', 'Touwtjespringen', 'Boksen', 'Basketballen', 'Yoga doen'],
        eigenschappen: ['Sportief', 'Bezweet', 'Snel', 'Sterk', 'Lenig', 'Kapot', 'Competitief', 'Geblesseerd'],
        personen: ['Scheidsrechter', 'Keeper', 'Jockey', 'Bokser', 'Coach', 'Turnster', 'Wielrenner', 'Supporter']
      } },
      { id: 'eten', name: 'Eten & drinken', icon: 'cat-eten-cultuur', words: {
        objecten: ['Banaan', 'Pizza', 'IJsje', 'Spaghetti', 'Croissant', 'Wafel', 'Popcorn', 'Ananas'],
        activiteiten: ['Koken', 'Pannenkoeken bakken', 'Barbecueën', 'Tafel dekken', 'Proeven', 'Eten met stokjes', 'Smoothie mixen', 'Uien snijden'],
        eigenschappen: ['Zuur', 'Pikant', 'Heet', 'Kleverig', 'Knapperig', 'Zoet', 'Smakelijk', 'Uitgehongerd'],
        personen: ['Kok', 'Slager', 'IJsverkoper', 'Serveerster', 'Barista', 'Frituurbaas', 'Sommelier', 'Pizzabakker']
      } },
      { id: 'reizen', name: 'Reizen', icon: 'sab-plekken', words: {
        objecten: ['Koffer', 'Paspoort', 'Vliegtuig', 'Landkaart', 'Zonnebril', 'Tent', 'Boot', 'Treinkaartje'],
        activiteiten: ['Koffer pakken', 'Inchecken', 'Zonnebaden', 'Liften', 'Snorkelen', 'Souvenirs kopen', 'De weg vragen', 'Op een kameel rijden'],
        eigenschappen: ['Jetlag', 'Gebruind', 'Avontuurlijk', 'Heimwee', 'Zeeziek', 'Ontspannen', 'Uitgeput', 'Toeristisch'],
        personen: ['Piloot', 'Stewardess', 'Gids', 'Douanier', 'Kapitein', 'Toerist', 'Strandwacht', 'Rugzakreiziger']
      } },
      { id: 'fantasie', name: 'Film & fantasie', icon: 'sab-fantasie', words: {
        objecten: ['Toverstaf', 'Kroon', 'Zwaard', 'Schatkist', 'Vliegend tapijt', 'Spookhuis', 'Ruimteschip', 'Kristallen bol'],
        activiteiten: ['Toveren', 'Vliegen op een bezem', 'Een draak verslaan', 'Spoken jagen', 'Zwaardvechten', 'Teleporteren', 'Onzichtbaar worden', 'Een wens doen'],
        eigenschappen: ['Betoverd', 'Doorzichtig', 'Eng', 'Magisch', 'Heldhaftig', 'Vervloekt', 'Reusachtig', 'Piepklein'],
        personen: ['Tovenaar', 'Heks', 'Ridder', 'Prinses', 'Piraat', 'Vampier', 'Superheld', 'Zeemeermin']
      } }
    ]
  };
})();
