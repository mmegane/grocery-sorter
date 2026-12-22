/* Grocery Sorter: interface text (English and Swedish). To add a language, copy a block,
   translate it, and teach ctx.lang() in editor.js about it. */
(function (root) {
  'use strict';
  var GS = root.GS = root.GS || {};

  var strings = {
    en: {
      // the list
      addPlaceholder: 'Add an item', add: 'Add',
      viewLabel: 'Show the list', viewAisle: 'By aisle', viewWritten: 'As written',
      storeOrder: 'Store order', more: 'More',
      countLeft: '{n} left of {total}', allDone: 'All done',
      skipGroup: 'Skipped',
      emptyTitle: 'The list is empty',
      emptyHelp: 'Add items above. You can paste several lines at once.',
      emptyLocked: 'Editing is turned off for this note.',
      editItem: 'Edit', itemText: 'Item', itemCategory: 'Category', del: 'Delete', done: 'Done',
      autoCat: 'Automatic: {cat}', autoUnknown: 'Automatic: not recognised', skipItem: 'Skip (leave out)',

      // the ⋯ menu
      menuItems: 'Item categories…', menuCats: 'Categories and stores…', menuText: 'Edit as text…',
      menuCopy: 'Copy sorted list', menuDownload: 'Download sorted list',
      menuUncheck: 'Uncheck all', menuClear: 'Remove checked items',

      // messages
      added1: 'Added {item}.', addedN: 'Added {n} items.',
      back1: 'Put {item} back on the list.', backN: 'Put {n} items back on the list.',
      already1: '{item} is already on the list.', alreadyN: '{n} items were already on the list.',
      deleted: 'Deleted {item}.', removed1: 'Removed 1 checked item.', removedN: 'Removed {n} checked items.',
      unchecked1: 'Unchecked 1 item.', uncheckedN: 'Unchecked {n} items.', nothingChecked: 'Nothing is checked off.',
      textSaved: 'List updated.', undo: 'Undo', undone: 'Undone.',
      copiedList: 'Sorted list copied.', downloaded: 'Downloaded “{name}”.',
      remoteChanged: 'The list was changed somewhere else, so your edit was stopped.',

      // notices
      waiting: 'Waiting for Standard Notes…', demoBtn: 'Try the demo',
      demo: 'Demo: not connected to Standard Notes, nothing is saved.',
      locked: 'Editing is turned off for this note (Prevent editing).',
      rewrite: 'When you change something, this note is saved as a plain checklist: headings and indentation are removed.',
      rewriteSuper: 'This note is still in Super format. When you change something, it is saved as a plain checklist.',
      unsupported: 'This note can’t be read as a list, so Grocery Sorter won’t change it. Switch it back to its earlier note type.',

      // the text sheet
      textEditTitle: 'Edit as text', save: 'Save', cancel: 'Cancel', close: 'Close', copy: 'Copy',
      textEditHelp: 'One item per line. Start a line with “- [x]” to mark it as checked off. Saving replaces the list.',
      textCopyTitle: 'Sorted list', copyFailed: 'Couldn’t copy automatically. Select the text and copy it.',
      exportTitle: 'Your settings',
      exportHelp: 'Your categories, store orders and item choices. Keep the text as a backup, or import it in another copy of Grocery Sorter.',
      importTitle: 'Import settings', importOk: 'Import',
      importHelp: 'Paste settings copied from Grocery Sorter, for example from the old toolbar version. They replace your categories, store orders and item choices.',
      importBad: 'That isn’t settings text from Grocery Sorter.', imported: 'Settings imported.', copied: 'Copied.',

      // the Categories and stores sheet
      orderTitle: 'Categories and stores',
      orderHelp: 'The list is sorted top to bottom in this order. Drag the handle or use the arrows. Your own categories are in bold.',
      moveUp: 'Move up', moveDown: 'Move down', grip: 'Drag to reorder', edit: 'Edit',
      presets: 'Store orders', presetDefault: 'Default', presetNew: 'New', presetRename: 'Rename', presetDelete: 'Delete',
      presetHelp: 'Each store order keeps its own category order. A new one starts as a copy of the order in use. Pick the store above the list.',
      presetNewTitle: 'New store order', presetRenameTitle: 'Rename store order', presetName: 'Name, for example the store', presetCreate: 'Create',
      errLimit: 'Too many store orders.',
      editTitle: 'Edit category', newCat: 'New category', catName: 'Category name',
      errEmpty: 'Enter a name.', errDuplicate: 'That name is already in use.',
      optLang: 'Language', langAuto: 'Automatic', optHeads: 'Show category headings', optAz: 'Sort A–Z within each category',
      optSplit: 'Split items at commas and semicolons',
      resetOrder: 'Reset order', forget: 'Forget item choices ({n})', confirm: 'Tap again to confirm',
      moveTitle: 'Back up or move settings',
      moveHelp: 'Settings sync with your account. To bring over the settings of the old toolbar version, copy them there and import them here.',
      exportBtn: 'Export settings', importBtn: 'Import settings',

      // the Item categories sheet
      itemsTitle: 'Item categories',
      itemsHelp: 'Choose which category an item goes in, including your own, or skip it. Choices apply to every list.',
      onlyUnknown: 'Only items not recognised', noRows: 'Nothing to show.',

      // the page the old toolbar version now shows (index.html)
      migTitle: 'Grocery Sorter is now a note type',
      migText: 'Install it again from the same link, then pick Grocery Sorter as the note type of your grocery lists. After that, remove this toolbar version.',
      migCopy: 'Copy my settings', migHow: 'How to switch',
      migCopied: 'Copied. In a Grocery Sorter note, open ⋯ → Categories and stores → Import settings and paste.',
      migNothing: 'This toolbar version has no saved settings to copy.',
      siteTitle: 'Grocery Sorter for Standard Notes',
      siteText: 'A note type for grocery lists: add items, check them off, and see them sorted by store department, in English or Swedish, in the order of your store.'
    },
    sv: {
      addPlaceholder: 'Lägg till en vara', add: 'Lägg till',
      viewLabel: 'Visa listan', viewAisle: 'Per avdelning', viewWritten: 'Som skrivet',
      storeOrder: 'Butiksordning', more: 'Mer',
      countLeft: '{n} kvar av {total}', allDone: 'Allt klart',
      skipGroup: 'Hoppas över',
      emptyTitle: 'Listan är tom',
      emptyHelp: 'Lägg till varor ovan. Du kan klistra in flera rader på en gång.',
      emptyLocked: 'Redigering är avstängd för den här anteckningen.',
      editItem: 'Redigera', itemText: 'Vara', itemCategory: 'Kategori', del: 'Ta bort', done: 'Klar',
      autoCat: 'Automatiskt: {cat}', autoUnknown: 'Automatiskt: känns inte igen', skipItem: 'Hoppa över (ta inte med)',

      menuItems: 'Varornas kategorier…', menuCats: 'Kategorier och butiker…', menuText: 'Redigera som text…',
      menuCopy: 'Kopiera sorterad lista', menuDownload: 'Ladda ner sorterad lista',
      menuUncheck: 'Avmarkera alla', menuClear: 'Ta bort avbockade varor',

      added1: 'Lade till {item}.', addedN: 'Lade till {n} varor.',
      back1: 'Lade tillbaka {item} på listan.', backN: 'Lade tillbaka {n} varor på listan.',
      already1: '{item} finns redan på listan.', alreadyN: '{n} varor fanns redan på listan.',
      deleted: 'Tog bort {item}.', removed1: 'Tog bort 1 avbockad vara.', removedN: 'Tog bort {n} avbockade varor.',
      unchecked1: 'Avmarkerade 1 vara.', uncheckedN: 'Avmarkerade {n} varor.', nothingChecked: 'Inget är avbockat.',
      textSaved: 'Listan har uppdaterats.', undo: 'Ångra', undone: 'Ångrat.',
      copiedList: 'Den sorterade listan har kopierats.', downloaded: 'Laddade ner ”{name}”.',
      remoteChanged: 'Listan ändrades på annat håll, så din redigering avbröts.',

      waiting: 'Väntar på Standard Notes…', demoBtn: 'Prova demon',
      demo: 'Demo: inte ansluten till Standard Notes, inget sparas.',
      locked: 'Redigering är avstängd för den här anteckningen (Förhindra redigering).',
      rewrite: 'När du ändrar något sparas anteckningen som en enkel checklista: rubriker och indrag tas bort.',
      rewriteSuper: 'Anteckningen är fortfarande i Super-format. När du ändrar något sparas den som en enkel checklista.',
      unsupported: 'Anteckningen kan inte läsas som en lista, så Grocery Sorter ändrar den inte. Byt tillbaka till den tidigare anteckningstypen.',

      textEditTitle: 'Redigera som text', save: 'Spara', cancel: 'Avbryt', close: 'Stäng', copy: 'Kopiera',
      textEditHelp: 'En vara per rad. Börja en rad med ”- [x]” för att markera den som avbockad. När du sparar ersätts listan.',
      textCopyTitle: 'Sorterad lista', copyFailed: 'Kunde inte kopiera automatiskt. Markera texten och kopiera den.',
      exportTitle: 'Dina inställningar',
      exportHelp: 'Dina kategorier, butiksordningar och varuval. Spara texten som säkerhetskopia, eller importera den i en annan kopia av Grocery Sorter.',
      importTitle: 'Importera inställningar', importOk: 'Importera',
      importHelp: 'Klistra in inställningar som kopierats från Grocery Sorter, till exempel från den gamla verktygsfältsversionen. De ersätter dina kategorier, butiksordningar och varuval.',
      importBad: 'Det där är ingen inställningstext från Grocery Sorter.', imported: 'Inställningarna har importerats.', copied: 'Kopierat.',

      orderTitle: 'Kategorier och butiker',
      orderHelp: 'Listan sorteras uppifrån och ned i den här ordningen. Dra i handtaget eller använd pilarna. Dina egna kategorier står i fetstil.',
      moveUp: 'Flytta upp', moveDown: 'Flytta ned', grip: 'Dra för att ändra ordning', edit: 'Redigera',
      presets: 'Butiksordningar', presetDefault: 'Standard', presetNew: 'Ny', presetRename: 'Byt namn', presetDelete: 'Ta bort',
      presetHelp: 'Varje butiksordning har sin egen kategoriordning. En ny börjar som en kopia av den som används. Välj butik ovanför listan.',
      presetNewTitle: 'Ny butiksordning', presetRenameTitle: 'Byt namn på butiksordning', presetName: 'Namn, till exempel butiken', presetCreate: 'Skapa',
      errLimit: 'För många butiksordningar.',
      editTitle: 'Redigera kategori', newCat: 'Ny kategori', catName: 'Kategorinamn',
      errEmpty: 'Ange ett namn.', errDuplicate: 'Namnet används redan.',
      optLang: 'Språk', langAuto: 'Automatiskt', optHeads: 'Visa kategorirubriker', optAz: 'Sortera A–Ö inom varje kategori',
      optSplit: 'Dela varor vid kommatecken och semikolon',
      resetOrder: 'Återställ ordning', forget: 'Glöm varuval ({n})', confirm: 'Tryck igen för att bekräfta',
      moveTitle: 'Säkerhetskopiera eller flytta inställningar',
      moveHelp: 'Inställningarna synkas med ditt konto. För att ta med inställningarna från den gamla verktygsfältsversionen: kopiera dem där och importera dem här.',
      exportBtn: 'Exportera inställningar', importBtn: 'Importera inställningar',

      itemsTitle: 'Varornas kategorier',
      itemsHelp: 'Välj vilken kategori en vara hör till, även dina egna, eller hoppa över den. Valen gäller alla listor.',
      onlyUnknown: 'Bara varor som inte känns igen', noRows: 'Inget att visa.',

      migTitle: 'Grocery Sorter är nu en anteckningstyp',
      migText: 'Installera den igen från samma länk och välj sedan Grocery Sorter som anteckningstyp för dina inköpslistor. Ta därefter bort den här verktygsfältsversionen.',
      migCopy: 'Kopiera mina inställningar', migHow: 'Så byter du',
      migCopied: 'Kopierat. I en Grocery Sorter-anteckning: öppna ⋯ → Kategorier och butiker → Importera inställningar och klistra in.',
      migNothing: 'Den här verktygsfältsversionen har inga sparade inställningar att kopiera.',
      siteTitle: 'Grocery Sorter för Standard Notes',
      siteText: 'En anteckningstyp för inköpslistor: lägg till varor, bocka av dem och se dem sorterade per avdelning, på svenska eller engelska, i din butiks ordning.'
    }
  };

  function t(lang, key, params) {
    var s = (strings[lang] || strings.en)[key];
    if (s == null) s = strings.en[key];
    if (s == null) s = key;
    if (params) Object.keys(params).forEach(function (k) { s = s.split('{' + k + '}').join(params[k]); });
    return s;
  }

  GS.i18n = { strings: strings, t: t };
  if (typeof module === 'object' && module.exports) module.exports = GS;
})(typeof self !== 'undefined' ? self : globalThis);
