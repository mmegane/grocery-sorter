/* Grocery Sorter: interface text (English and Swedish). To add a language, copy a block,
   translate it, and teach ctx.lang() in app.js about it. */
(function (root) {
  'use strict';
  var GS = root.GS = root.GS || {};

  var strings = {
    en: {
      stripTitle: 'Grocery Sorter', open: 'Open', close: 'Close',
      untitled: 'Untitled', fmtSuper: 'Super note', fmtText: 'Text note',
      unknownCount: '{n} not recognised', skippedCount: '{n} skipped',
      noItems: 'No items found in this note.',
      unsupported: 'This note type isn’t supported. Super notes and plain or Markdown text notes work.',
      waiting: 'Waiting for Standard Notes… If it asks, allow access to the working note.',
      demo: 'Demo mode: not connected to Standard Notes.', demoBtn: 'Try the demo',
      items: 'Items', categories: 'Categories', makeCopy: 'Make sorted copy', storeOrder: 'Store order',
      autoOpen: 'Open automatically on this note',
      newTitle: 'Title for the new note', copyTitle: 'Copy title', copyList: 'Copy list', download: 'Download .md',
      how: 'Plugins can’t create notes in Standard Notes, and this one never edits yours. Paste into a new note, or import the downloaded file (Account menu → Import); its name becomes the title.',
      copiedList: 'List copied. Create a new note and paste it.', copiedTitle: 'Title copied.',
      copyFailed: 'Couldn’t copy automatically. Select the text below and copy it.',
      downloaded: 'Downloaded “{name}”. Import it from the Account menu.',
      orderTitle: 'Categories', done: 'Done',
      orderHelp: 'Items are sorted top to bottom in this order. Drag the handle or use the arrows. Your own categories are in bold.',
      moveUp: 'Move up', moveDown: 'Move down', grip: 'Drag to reorder', edit: 'Edit',
      presets: 'Store orders', presetDefault: 'Default', presetNew: 'New', presetRename: 'Rename', presetDelete: 'Delete',
      presetHelp: 'Each store order keeps its own category order. A new one starts as a copy of the order in use. Pick the store on the main panel.',
      presetNewTitle: 'New store order', presetRenameTitle: 'Rename store order', presetName: 'Name, for example the store', presetCreate: 'Create',
      errLimit: 'Too many store orders.',
      editTitle: 'Edit category', save: 'Save', cancel: 'Cancel', del: 'Delete',
      newCat: 'New category', catName: 'Category name', add: 'Add',
      errEmpty: 'Enter a name.', errDuplicate: 'That name is already in use.',
      optLang: 'Language', langAuto: 'Automatic', optHeads: 'Show category headings', optAz: 'Sort A–Z within each category',
      optSplit: 'Split items at commas and semicolons',
      resetOrder: 'Reset order', forget: 'Forget item choices ({n})', confirm: 'Tap again to confirm',
      panelSize: 'Panel size',
      sizeHelp: 'Drag the bar at the top of the panel to resize it. Remember the size to keep it on this kind of device.',
      rememberSize: 'Remember this size', resetSize: 'Reset size',
      othersTitle: 'Other notes', othersHide: 'Hide Grocery Sorter', othersShow: 'Show a small Open bar',
      othersHelp: 'Notes that aren’t set to open automatically. Until one is, every note shows the Open bar.',
      autoHint: 'Once you save, only notes set to open automatically show Grocery Sorter. To change that: Categories → Other notes.',
      itemsTitle: 'Items',
      itemsHelp: 'Choose which category an item goes in, including your own, or skip it. Choices apply to every note.',
      onlyUnknown: 'Only items not recognised', autoCat: 'Automatic: {cat}', autoUnknown: 'Automatic: not recognised',
      skipItem: 'Skip (leave out)', noRows: 'Nothing to show.',
      saveText: 'Unsaved changes. Save before you switch notes. Saving makes Standard Notes reload its toolbar, so this panel closes until you switch notes.',
      saveBtn: 'Save', discard: 'Discard', saved: 'Saved.',
      resizeLabel: 'Resize the panel (drag, or use the arrow keys)',
      nItem: 'item', nItems: 'items', nCat: 'category', nCats: 'categories'
    },
    sv: {
      stripTitle: 'Grocery Sorter', open: 'Öppna', close: 'Stäng',
      untitled: 'Namnlös', fmtSuper: 'Super-anteckning', fmtText: 'Textanteckning',
      unknownCount: '{n} känns inte igen', skippedCount: '{n} hoppas över',
      noItems: 'Hittade inga varor i anteckningen.',
      unsupported: 'Anteckningstypen stöds inte. Super-anteckningar och vanliga text- eller Markdown-anteckningar fungerar.',
      waiting: 'Väntar på Standard Notes… Om du blir tillfrågad, tillåt åtkomst till den aktuella anteckningen.',
      demo: 'Demoläge: inte ansluten till Standard Notes.', demoBtn: 'Prova demon',
      items: 'Varor', categories: 'Kategorier', makeCopy: 'Skapa sorterad kopia', storeOrder: 'Butiksordning',
      autoOpen: 'Öppna automatiskt i den här anteckningen',
      newTitle: 'Rubrik för den nya anteckningen', copyTitle: 'Kopiera rubrik', copyList: 'Kopiera lista', download: 'Ladda ner .md',
      how: 'Tillägg kan inte skapa anteckningar i Standard Notes, och det här ändrar aldrig din. Klistra in i en ny anteckning, eller importera den nedladdade filen (kontomenyn → Import); filnamnet blir rubriken.',
      copiedList: 'Listan kopierad. Skapa en ny anteckning och klistra in den.', copiedTitle: 'Rubriken kopierad.',
      copyFailed: 'Kunde inte kopiera automatiskt. Markera texten nedan och kopiera den.',
      downloaded: 'Laddade ner ”{name}”. Importera den via kontomenyn.',
      orderTitle: 'Kategorier', done: 'Klar',
      orderHelp: 'Varorna sorteras uppifrån och ned i den här ordningen. Dra i handtaget eller använd pilarna. Dina egna kategorier står i fetstil.',
      moveUp: 'Flytta upp', moveDown: 'Flytta ned', grip: 'Dra för att ändra ordning', edit: 'Redigera',
      presets: 'Butiksordningar', presetDefault: 'Standard', presetNew: 'Ny', presetRename: 'Byt namn', presetDelete: 'Ta bort',
      presetHelp: 'Varje butiksordning har sin egen kategoriordning. En ny börjar som en kopia av den som används. Välj butik på huvudpanelen.',
      presetNewTitle: 'Ny butiksordning', presetRenameTitle: 'Byt namn på butiksordning', presetName: 'Namn, till exempel butiken', presetCreate: 'Skapa',
      errLimit: 'För många butiksordningar.',
      editTitle: 'Redigera kategori', save: 'Spara', cancel: 'Avbryt', del: 'Ta bort',
      newCat: 'Ny kategori', catName: 'Kategorinamn', add: 'Lägg till',
      errEmpty: 'Ange ett namn.', errDuplicate: 'Namnet används redan.',
      optLang: 'Språk', langAuto: 'Automatiskt', optHeads: 'Visa kategorirubriker', optAz: 'Sortera A–Ö inom varje kategori',
      optSplit: 'Dela varor vid kommatecken och semikolon',
      resetOrder: 'Återställ ordning', forget: 'Glöm varuval ({n})', confirm: 'Tryck igen för att bekräfta',
      panelSize: 'Panelstorlek',
      sizeHelp: 'Dra i listen högst upp på panelen för att ändra storleken. Kom ihåg storleken för att behålla den på den här typen av enhet.',
      rememberSize: 'Kom ihåg den här storleken', resetSize: 'Återställ storlek',
      othersTitle: 'Andra anteckningar', othersHide: 'Dölj Grocery Sorter', othersShow: 'Visa en liten Öppna-rad',
      othersHelp: 'Anteckningar som inte öppnas automatiskt. Tills någon gör det visar alla anteckningar Öppna-raden.',
      autoHint: 'När du har sparat syns Grocery Sorter bara i anteckningar som öppnas automatiskt. Ändra det under Kategorier → Andra anteckningar.',
      itemsTitle: 'Varor',
      itemsHelp: 'Välj vilken kategori en vara hör till, även dina egna, eller hoppa över den. Valen gäller alla anteckningar.',
      onlyUnknown: 'Bara varor som inte känns igen', autoCat: 'Automatiskt: {cat}', autoUnknown: 'Automatiskt: känns inte igen',
      skipItem: 'Hoppa över (ta inte med)', noRows: 'Inget att visa.',
      saveText: 'Osparade ändringar. Spara innan du byter anteckning. När du sparar laddar Standard Notes om verktygsfältet, så panelen stängs tills du byter anteckning.',
      saveBtn: 'Spara', discard: 'Ångra ändringar', saved: 'Sparat.',
      resizeLabel: 'Ändra panelens storlek (dra, eller använd piltangenterna)',
      nItem: 'vara', nItems: 'varor', nCat: 'kategori', nCats: 'kategorier'
    }
  };

  function t(lang, key, params) {
    var s = (strings[lang] || strings.en)[key];
    if (s == null) s = strings.en[key];
    if (s == null) s = key;
    if (params) Object.keys(params).forEach(function (k) { s = s.split('{' + k + '}').join(params[k]); });
    return s;
  }
  function plural(lang, n, one, many) { return n + ' ' + t(lang, n === 1 ? one : many); }

  GS.i18n = { strings: strings, t: t, plural: plural };
  if (typeof module === 'object' && module.exports) module.exports = GS;
})(typeof self !== 'undefined' ? self : globalThis);
