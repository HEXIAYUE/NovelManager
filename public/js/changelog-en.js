(() => {
  const releases = {
    '1.2.3': {
      title: 'Phone sync and web import improvements',
      added: ['Added “Sync to phone”: the export dialog creates fixed LAN TXT / EPUB links and QR codes with the chapter count. On the same Wi-Fi, scan or paste a link to import the book, and the latest content is fetched whenever chapters change.'],
      improved: [
        'Whole-book web import now detects the cover, author and description and fills them into the project without overwriting existing values.',
        'Whole-book crawling paces requests, retries after detecting login or verification pages, and stops with a notice when the site keeps blocking.',
        'Phone sync downloads are more reliable: links include the book title and .txt / .epub suffix, support resumable Range requests, cache generated EPUB files and log export requests on the server.'
      ],
      fixed: [
        'Web import filters out login and verification noise chapters and reports how many pages were skipped.',
        'Fixed “Read” app network import failures by using download links with .txt / .epub suffixes.'
      ]
    },
    '1.2.2': {
      title: 'Reading appearance and time display',
      added: ['Reading settings now include colors, font, size, line spacing, text width and paragraph indentation, saved locally.'],
      improved: ['The library and sidebar have separate reading shortcuts. Projects are sorted by recent activity.', 'Times follow the system time zone.'],
      fixed: ['Aligned icons and buttons consistently.']
    },
    '1.2.1': {
      title: 'Navigation and usability improvements',
      added: ['Added page routes for the library, projects and changelog, with support for browser history and direct links.', 'Chapter management now shows 50 chapters per page, with page navigation and a reset when searching.'],
      improved: [
        'The cover can be removed from its preview in project settings. Changes take effect when saved.',
        'Chapter dialogs now accept a sequence number and reorder chapters on save.',
        'Web import now includes step-by-step bookmark instructions.',
        'Web import can collect a whole book from chapter or contents pages. Pages without a contents or next-chapter link still import individually.',
        'Import progress and sending status are displayed in the center of the page.',
        'Improved delivery from supported web pages. Existing bookmarks need to be recreated.',
        'Library cards show the last content update. Read books are sorted by last reading time, and unread books by last update.',
        'The reading page has its own route and restores the saved reading position.'
      ],
      fixed: [
        'EPUB cover pages no longer appear as extra entries in the reading contents.',
        'Previous and next chapter buttons are hidden at the beginning and end of a book.',
        'The web import result now opens in the current tab when collection finishes.',
        'Web import now detects additional Chinese page encodings to preserve chapter titles and text.'
      ]
    },
    '1.2.0': {
      title: 'Themes and library management',
      added: ['Added six accent colors and light, dark and system display modes.', 'Moved the changelog to the top bar and grouped notes by additions, improvements and fixes.'],
      improved: ['Project management is now part of the library, including editing and bulk deletion.', 'Reading views, dialogs, sidebars and forms follow the selected theme.'],
      fixed: []
    },
    '1.1.1': {
      title: 'EPUB cover fixes',
      added: ['Web import can send cover images to the project and set them as covers.'],
      improved: ['Available online covers can be stored locally, with image type detection.', 'WebP covers are converted to JPEG for EPUB compatibility.', 'The export dialog now warns when a local cover is missing.'],
      fixed: ['EPUB exports now include cover references for reading applications.']
    },
    '1.1.0': {
      title: 'Project management and reading improvements',
      added: ['Added a changelog page with release notes.', 'Added project editing, individual deletion and bulk deletion.', 'Library cards and project pages now display content update times and reading progress.'],
      improved: ['Required fields are marked with an asterisk in dialogs.'],
      fixed: ['Improved slow auto-reading, spacebar pause and resume, and reading position tracking.']
    },
    '1.0.0': {
      title: 'Initial release',
      added: [
        'Novel library with project creation, editing, deletion and local or linked covers.',
        'Local HTML and TXT import with file sorting, chapter merging and encoding detection.',
        'Web import through a bookmark inbox or direct import from supported pages.',
        'Text parsing with chapter title detection and navigation and advertisement filtering.',
        'Chapter management with editing, reading, deletion, search, cleanup and ordering.',
        'Continuous reading with a table of contents, automatic scrolling and saved positions.',
        'TXT and EPUB export, including selected chapters and book metadata.',
        'Activity logs, local SQLite storage and automated tests.'
      ],
      improved: [],
      fixed: []
    }
  };
  window.localizeVersion = version => window.getUiLanguage?.() === 'en' && releases[version.version]
    ? { ...version, ...releases[version.version] } : version;
})();
