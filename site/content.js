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
    tagline: 'Follow Christ into the underworld, breaking through the gates of Hades',
    // The second hero button: scrolls down into the fall.
    begin: 'Begin the descent',
    // Small labels that say where a picture comes from.
    tagCinematic: 'Cinematic',
    tagEngine: 'In-engine',
    // Looping ambience for the sound buttons (hero corner, top bar, menu). It never starts by itself.
    // Empty this line to hide the sound buttons.
    ambience: '/media/ambience.mp3',
    // Where the loop starts in that file and how long it is, in seconds (the file repeats a quarter second
    // of itself at each end so the loop has no gap). Change it only together with the file.
    ambienceLoop: '0.25,37',
    // The word beside the sound button in the phone menu.
    soundLabel: 'Sound',
    soundOn: 'Turn sound on',
    soundOff: 'Turn sound off',
    videoPause: 'Pause background video',
    videoPlay: 'Play background video',
  },

  // The strip at the foot of the first screen: what the game is, at a glance. Keep each value short.
  facts: [
    ['Genre', 'Christian dark fantasy soulslike'],
    ['Platform', 'PC (Steam)'],
    ['Engine', 'Unreal Engine 5'],
    ['Release', 'To be announced'],
  ],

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
    // One line per beat of the fall, in the order the pictures run:
    // He waits in the rift and dives, the legionary follows, Hades comes into view.
    lines: [
      'Between the cross and the empty tomb, Christ descended into Hades.',
      'One legionary follows Him down, armed with steel and faith.',
      'Its gates are burning. Its captives wait in chains.',
    ],
    // Where the fall ends: the first picture of the game itself.
    arrival: {
      kicker: 'Hades',
      place: 'The Abyss',
      alt: 'Corvus on a cliff edge above a burning chasm of roots, with crows circling.',
    },
  },

  // Who you play. One or two short lines; the picture does the rest. There is no title: kicker and name make
  // the small line above the words ("You are Corvus").
  corvus: {
    kicker: 'You are',
    name: 'Corvus',
    lines: ['A legionary of Rome. He was at the cross when the earth opened, and he went in after Him.'],
    alt: 'Corvus, a Roman legionary in plate armor and a crested helmet, lit by cold light in a cave, his shield at his side.',
    // What he carries. Each label points at a spot on the picture: at is 'left% top%' of the picture itself,
    // label is where the words sit. wide: true marks gear that a phone's narrow crop cuts off.
    gearTitle: 'What he carries',
    gear: [
      { name: 'Galea', note: 'Crested helm', at: '50.4% 33.5%', label: '66.5% 24%' },
      { name: 'Lorica', note: 'Plate cuirass', at: '52% 62%', label: '66.5% 43%' },
      { name: 'Scutum', note: 'Shield', at: '66% 73%', label: '73% 60.5%', wide: true },
      { name: 'Cingulum', note: 'Lion-buckled belt', at: '48.6% 84%', label: '21.5% 78%', side: 'left' },
    ],
  },

  harrowing: {
    title: 'The Harrowing',
    // The four things you do in the game. Each gets a name and one line.
    // image is the picture behind each one (cinematic: true for a still from the cinematics, focus as in
    // world.shots). The last has none: it plays over the torch-lit passage, the game running.
    pillars: [
      {
        name: 'Battle demons', line: 'Meet the fallen blade to blade. Learn every one of them, then break them.',
        image: 'anathema-06', focus: '55% 50%',
        alt: 'Corvus swings his sword at Anathema behind a raised shield while the demon sweeps an arc of fire across the hall.',
      },
      {
        name: 'Summon angels', line: 'Call down the hosts of Heaven. They answer those who keep the faith.',
        image: 'st-michael', cinematic: true, focus: '50% 30%',
        alt: 'St. Michael the archangel in close-up: a gold breastplate with a lion on the chest, a red cape, white wings and a ring of light behind his head, his sword held upright.',
      },
      {
        name: 'Liberate souls', line: 'The captives of Hades wait in chains. Strike them off and lead them out.',
        image: 'lost-soul-05', focus: '50% 50%',
        alt: 'A Lost Soul with a spiked mace faces Corvus beneath a towering statue, among burning carts in red light.',
      },
      { name: 'Conquer Hell and death', line: 'Walk with Christ to the throne of Death and tear its kingdom down.' },
    ],
    verse: 'O death, where is thy sting? O grave, where is thy victory?',
    verseSource: '1 Corinthians 15:55',
    imageAlt: 'Seen from behind, Corvus walks toward firelight at the mouth of a cave, a shaft of pale light falling beside him.',
  },

  world: {
    title: 'The World',
    intro: 'Ruined temples under a sky of stone, lit only by what is burning.',
    // focus (optional) is the part of the picture to keep in view when the frame crops it: 'left% top%'.
    // cinematic: true marks a picture that comes from the cinematics, not an in-engine capture.
    // It gets the "Cinematic" label; every other picture gets "In-engine".
    shots: [
      { image: 'goat-02', caption: 'The burning quarter', alt: 'Corvus and a horned demon in a dark street below a stone hall, a shaft of pale light falling across it and a cliff on fire behind.' },
      { image: 'goat-04', caption: 'Goat demons in the street', focus: '60% 50%', alt: 'Three horned goat demons close in along a paved street while Corvus braces behind his shield beside a brick wall.' },
      { image: 'goat-03', caption: 'The street of fire', focus: '62% 50%', alt: 'A narrow street lit orange by fire, a shaft of white light falling on Corvus as goat demons come at him from both sides.' },
      { image: 'lost-soul-06', caption: 'Before the statue', focus: '38% 50%', alt: 'A towering statue with a spear, lit red by burning carts in a cavern, with two small figures fighting at its feet.' },
      { image: 'anathema-07', caption: 'The rotunda', alt: 'Anathema, small and burning, stands in a round hall of giant statues lit by fire.' },
      { image: 'anathema-16', caption: 'Anathema’s fire', alt: 'A beam of fire tears across a ruined temple floor between broken columns and a fallen statue.' },
      { image: 'anathema-17', caption: 'Anathema’s hall', alt: 'Corvus, shield up, faces Anathema across a floor of rubble and fallen columns under shafts of smoky light.' },
      { image: 'goat-01', caption: 'A cold courtyard', focus: '40% 50%', alt: 'Corvus crouches behind his shield in a courtyard of blue stone, a fire burning at the far wall where a goat demon waits.' },
    ],
    viewLarger: 'View larger',
    closeLightbox: 'Close',
    previous: 'Previous image',
    next: 'Next image',
  },

  below: {
    title: 'What Waits Below',
    // Show, don't tell: the page prints no name over an enemy, only its line. name is read by screen readers
    // and labels the section. focus (optional) is the part of the picture to keep in view on a narrow screen:
    // 'left% top%'.
    enemies: [
      {
        name: 'Lost Soul',
        line: 'Kept too long below. It no longer remembers the light.',
        image: 'lost-soul',
        focus: '44% 50%',
        alt: 'A hooded figure with glowing eyes stands before a towering Roman statue in red firelight, facing Corvus.',
      },
      {
        name: 'Goat Demon',
        line: 'Horns, hooves and burning eyes. They hunt the streets in packs.',
        image: 'goat-08',
        focus: '21% 50%',
        alt: 'A tall goat demon with long curved horns and burning eyes lunges at Corvus, who stands behind his shield in a shaft of pale light.',
      },
      {
        name: 'Anathema',
        line: 'Cast down from Heaven. It kept the wings.',
        image: 'anathema',
        alt: 'A winged demon with a burning core waits among fallen Corinthian columns in a ruined Roman temple.',
      },
      {
        name: 'St. Michael',
        line: "Not everything below is fallen. The captain of Heaven's host stands in the deep.",
        image: 'st-michael-shrine',
        // From the cinematics, so it carries the "Cinematic" label (see world.shots above).
        cinematic: true,
        alt: 'St. Michael, a winged archangel in gold armor and a red cape, raises his sword into a shaft of light above a ring of candles while Corvus looks up at him.',
      },
    ],
  },

  trailer: {
    title: 'Trailer',
    // Paste the YouTube video ID (the part after "v=") to replace the placeholder.
    // Example: for https://www.youtube.com/watch?v=abc123XYZ use 'abc123XYZ'.
    youtubeId: '',
    comingSoon: 'Coming soon',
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
    intro: 'Everything you need to cover Descensus: The Harrowing of Hades. All screenshots and footage in this kit are captured in-engine.',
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
    // Keep this list in step with PRESS_SHOTS in scripts/build-images.mjs (it makes the files and the ZIP).
    downloadAll: 'Download all screenshots (ZIP)',
    downloadJpg: 'Download JPG',
    screenshots: [
      { image: 'abyss', label: 'The Abyss' },
      { image: 'anathema', label: 'Anathema' },
      { image: 'goat-08', label: 'Goat Demon' },
      { image: 'lost-soul', label: 'Lost Soul' },
      { image: 'anathema-06', label: 'Corvus against Anathema' },
      { image: 'goat-04', label: 'Goat demons in the street' },
      { image: 'goat-02', label: 'The burning quarter' },
      { image: 'anathema-17', label: 'Anathema’s hall' },
      { image: 'corvus-01', label: 'Corvus' },
      { image: 'corvus-02', label: 'Corvus at the cave mouth' },
    ],
    footageTitle: 'Footage',
    footage: [
      { label: 'Cavern flythrough, 1080p MP4', file: '/press/descensus-flythrough-1080p.mp4' },
      { label: 'The Abyss loop, 1440p MP4', file: '/media/hero-1440.h264.mp4' },
    ],
    back: 'Back to the site',
  },
};
