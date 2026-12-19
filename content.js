// Edit the dedication here. Use {name} wherever the first name should appear.
globalThis.gift = {
  name: 'Rosemary',
  birthday: { month: 4, day: 7 }, // Local calendar date. No birth year is needed.
  showMilliseconds: false, // Opt in to the original fine-grained timer.
  copy: {
    brand: 'For my sister',
    greeting: 'Dear',
    introduction: 'Of all the things I’m grateful for, one of the sweetest is getting to call you my sister.',
    wishesHeading: 'My wishes for you',
    albumHeading: 'Our memories',
    letterTitle: 'Dear {name},',
    closing: 'With love, always',
    birthdayHeading: 'Until your birthday',
    birthdayGreeting: 'Happy Birthday,',
    birthdayIntro: 'Today is yours. I made you a little film to celebrate the joy of calling you my sister.',
    celebration: 'Happy Birthday, {name}!',
    wishMade: 'May the wish you kept to yourself come true.',
    title: 'Dear {name} — A birthday letter for my sister',
    description: 'A letter, three birthday wishes and a little music for my sister. Open the envelope and make a wish.'
  },

  letter: [
    'I could have written “Happy Birthday” and left it there. But then I’d have missed the chance to tell you how glad I am that you’re my sister.',
    'I hope the year ahead gives you the kind of laughter that makes it hard to finish a sentence. I hope you find time for the things you love, even on the busiest days.',
    'And on an ordinary day, long after the candles are out, I hope you come back to this little letter and read the part I mean most.',
    'I love you. I’m so grateful for you. Happy Birthday, {name}!'
  ],

  // Still lifes for the wishes. These are illustrations, separate from the family album.
  cover: {
    src: 'assets/images/cover.jpg',
    small: 'assets/images/cover-small.jpg',
    mobile: 'assets/images/cover-mobile.jpg',
    mobileAvif: 'assets/images/cover-mobile.avif',
    alt: 'A sprig of rosemary tucked into a crimson wax seal on a handwritten letter, surrounded by roses.'
  },
  wishes: [
    {
      title: 'Joy', src: 'assets/images/joy.jpg',
      alt: 'Drops of dew on the folds of a soft pink flower.',
      caption: 'Wishing you endless joy and laughter! 🥳'
    },
    {
      title: 'Dreams', src: 'assets/images/dreams.jpg',
      alt: 'Points of golden light sparkling on the sea.',
      caption: 'May all your dreams sparkle like confetti! ✨'
    },
    {
      title: 'Love', src: 'assets/images/birthday.jpg',
      alt: 'Three candles on an ivory cake tied with a red ribbon.',
      caption: 'May you always know how deeply you’re loved.'
    }
  ],

  // Add real images only with permission. The first becomes the portrait on the cover.
  // Each entry takes src, alt, title, caption and optional thumb, mobile and position ('50% 35%').
  photos: [],

  // Local files play first. Optional third-party embeds load only when selected.
  media: {
    song: {
      title: 'Birthday song', site: 'Mdundo',
      src: 'assets/media/birthday.mp3',
      player: 'https://mdundo.com/widget_song/3180651'
    },
    video: {
      title: 'Birthday video', site: 'YouTube',
      src: 'assets/media/birthday.mp4',
      poster: 'assets/images/birthday.jpg',
      description: 'Instrumental birthday music. An envelope opens the greeting to Rosemary. A pink flower and the sea carry wishes for joy, laughter and dreams that sparkle. Three candles light up the birthday cake.',
      player: 'https://www.youtube-nocookie.com/embed/5u4xTa3LR2U?rel=0&playsinline=1'
    }
  }
};
