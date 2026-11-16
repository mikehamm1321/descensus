/*
 * DESCENSUS: all site copy, links and settings live here.
 *
 * Edit any text between quotes, save, and the page reloads.
 * You never need to touch the HTML, CSS or JS to change wording or links.
 * Keep the quotes and commas; only change what's inside the quotes.
 */

export default {
  site: {
    name: 'Descensus',
    // The full game title, used in page titles, the hero and the press kit.
    fullTitle: 'Descensus: The Harrowing of Hades',
    studio: 'Descensus Studio LLC',
    // Full public address of the site, no trailing slash. Used for share previews.
    url: 'https://www.descensusthegame.com',
    year: 2026,
    description:
      'Descensus: The Harrowing of Hades is a Christian dark fantasy soulslike built in Unreal Engine 5. Follow Christ into Hades as Corvus, a Roman legionary: battle demons, summon angels, liberate souls, and conquer Hell and death.',
    // Short title for browser tabs and share cards.
    title: 'Descensus: The Harrowing of Hades | A Christian soulslike',
    // Describes the share image for screen readers on social platforms.
    shareImageAlt: 'The Descensus wordmark and subtitle, The Harrowing of Hades, over a winged demon in a burning Roman temple.',
    skipLink: 'Skip to content',
  },

  wishlist: {
    label: 'Wishlist on Steam',
    // Paste the real Steam store link here when the page is live. While this is
    // empty, every Steam button becomes the email sign-up button below instead.
    url: '',
    // Shown in place of the Steam button until there is a Steam page.
    pendingLabel: 'Get release news',
  },

  hero: {
    // The carved hero wordmark uses the Latin V. Everywhere else says "Descensus".
    inscription: 'DESCENSVS',
    // Set small beneath the carved wordmark.
    subtitle: 'The Harrowing of Hades',
    tagline: 'Follow Christ into the dark. Break the gates of Hades.',
    // Optional looping ambience for the sound toggle, e.g. '/media/ambience.mp3'.
    // The toggle stays hidden while this is empty (the gameplay clips have no audio).
    ambience: '',
    soundOn: 'Turn sound on',
    soundOff: 'Turn sound off',
    videoPause: 'Pause background video',
    videoPlay: 'Play background video',
  },

  nav: {
    descent: 'The Descent',
    harrowing: 'The Harrowing',
    world: 'The World',
    below: 'What Waits Below',
    trailer: 'Trailer',
    join: 'Join',
    menu: 'Menu',
    close: 'Close',
  },

  descent: {
    title: 'The Descent',
    // Revealed one at a time as you scroll. Keep it to two or three lines.
    lines: [
      'Between the cross and the empty tomb, Christ descended into Hades.',
      'Its gates are burning. Its captives wait in chains.',
      'One legionary follows Him down, armed with steel and faith.',
    ],
  },

  harrowing: {
    title: 'The Harrowing',
    // The four things you do in the game. Each gets a name and one line.
    pillars: [
      { name: 'Battle demons', line: 'Meet the fallen blade to blade. Learn every one of them, then break them.' },
      { name: 'Summon angels', line: 'Call down the hosts of Heaven. They answer those who keep the faith.' },
      { name: 'Liberate souls', line: 'The captives of Hades wait in chains. Strike them off and lead them out.' },
      { name: 'Conquer Hell and death', line: 'Walk with Christ to the throne of Death and tear its kingdom down.' },
    ],
    verse: 'O death, where is thy sting? O grave, where is thy victory?',
    verseSource: '1 Corinthians 15:55',
    imageAlt: 'Seen from behind, Corvus walks toward firelight at the mouth of a cave, a shaft of pale light falling beside him.',
  },

  world: {
    title: 'The World',
    intro: 'Ruined temples under a sky of stone, lit only by what is burning.',
    shots: [
      { image: 'abyss', caption: 'The Abyss', alt: 'Corvus on a cliff edge above a burning chasm of roots, with crows circling.' },
      { image: 'lost-soul', caption: 'Lost Soul', alt: 'A hooded figure with glowing eyes stands before a towering Roman statue in red firelight.' },
      { image: 'corvus-01', caption: 'Corvus', alt: 'Corvus, a Roman legionary in segmented armor and a crested helmet, lit by cold light in a cave.' },
    ],
    viewLarger: 'View larger',
    closeLightbox: 'Close',
    previous: 'Previous image',
    next: 'Next image',
  },

  below: {
    title: 'What Waits Below',
    enemies: [
      {
        name: 'Anathema',
        line: 'Cast down from Heaven. It kept the wings.',
        image: 'anathema',
        alt: 'A winged demon with a burning core waits among fallen Corinthian columns in a ruined Roman temple.',
      },
      {
        name: 'Battle Angel',
        line: 'Not everything below is fallen. Heaven keeps a host in the deep.',
        image: 'battle-angel-03',
        alt: 'A winged angel in silver armor stands on a stone altar in a shaft of light while Corvus bows before it.',
      },
    ],
  },

  trailer: {
    title: 'Trailer',
    // Paste the YouTube video ID (the part after "v=") to replace the placeholder.
    // Example: for https://www.youtube.com/watch?v=abc123XYZ use 'abc123XYZ'.
    youtubeId: '',
    comingSoon: 'Trailer coming soon',
    play: 'Play the trailer',
  },

  join: {
    title: 'Join the Descent',
    body: 'Release news, playtest invites and new footage. We only write when there is something to show.',
    // Sign-ups go to the site's own /api/subscribe, which adds them to the Resend list.
    formEndpoint: '/api/subscribe',
    // One quiet line under the form.
    note: 'Occasional updates only. Unsubscribe any time.',
    emailLabel: 'Email address',
    emailPlaceholder: 'you@example.com',
    submit: 'Sign up',
    sending: 'Signing up',
    success: "You're on the list. We'll write when there is something to show.",
    invalid: 'Enter an email address like name@example.com.',
    failed: "Sign-up didn't go through. Check your connection and try again.",
    followTitle: 'Follow the descent',
    // Only confirmed accounts are listed. Add YouTube or TikTok here when they exist:
    //   { name: 'YouTube', url: 'https://www.youtube.com/@yourHandle' },
    social: [
      { name: 'Instagram', url: 'https://www.instagram.com/descensus.harrowing.of.hades/' },
      { name: 'Reddit', url: 'https://www.reddit.com/user/descensusthegame/' },
    ],
  },

  footer: {
    pressLabel: 'Press kit',
    contactLabel: 'Contact',
    rights: 'All rights reserved.',
  },

  press: {
    title: 'Press kit',
    intro: 'Everything you need to cover Descensus: The Harrowing of Hades. All screenshots and footage are captured in-engine.',
    contactEmail: 'descensusthegame@gmail.com',
    contactNote: 'For interviews, preview builds and anything else, write to',
    factsTitle: 'Fact sheet',
    facts: [
      ['Title', 'Descensus: The Harrowing of Hades'],
      ['Developer', 'Descensus Studio LLC'],
      ['Publisher', 'Self-published'],
      ['Genre', 'Christian dark fantasy soulslike'],
      ['Engine', 'Unreal Engine 5'],
      ['Platforms', 'PC (Steam)'],
      ['Release', 'TBA'],
      ['Price', 'TBA'],
    ],
    aboutTitle: 'About the game',
    about: [
      'Descensus: The Harrowing of Hades is a Christian dark fantasy soulslike set in the hours between the cross and the empty tomb, when Christ descended into Hades. Players follow Him as Corvus, a Roman legionary, through the burned ruins of Rome sunk into the underworld.',
      'Battle demons in deliberate, punishing combat. Summon angels to fight at your side. Liberate the souls held captive in Hades. Then stand with Christ as He conquers Hell and death and breaks its gates for good.',
    ],
    websiteLabel: 'Website',
    logoTitle: 'Logo',
    logos: [
      { file: 'bone', use: 'On dark backgrounds' },
      { file: 'black', use: 'On light backgrounds' },
      { file: 'ember', use: 'Accent' },
    ],
    screenshotsTitle: 'Screenshots',
    screenshotsNote: '3840 × 2214 JPG, captured in Unreal Engine 5.',
    downloadAll: 'Download all screenshots (ZIP)',
    downloadJpg: 'Download JPG',
    screenshots: [
      { image: 'abyss', label: 'The Abyss' },
      { image: 'anathema', label: 'Anathema' },
      { image: 'lost-soul', label: 'Lost Soul' },
      { image: 'battle-angel-01', label: 'Battle Angel, temple' },
      { image: 'battle-angel-02', label: 'Battle Angel, altar' },
      { image: 'battle-angel-03', label: 'Corvus before the Battle Angel' },
      { image: 'corvus-01', label: 'Corvus' },
      { image: 'corvus-02', label: 'Corvus at the cave mouth' },
    ],
    footageTitle: 'Footage',
    footage: [
      { label: 'Cavern flythrough, 1080p MP4', file: '/press/descensus-flythrough-1080p.mp4' },
      { label: 'Hero loop, 1440p MP4', file: '/media/hero-1440.h264.mp4' },
    ],
    back: 'Back to the site',
  },
};
