/** Everything that changes without touching a component: links, price, testimonials and long copy. */
export const site = {
  name: "Replay Trader",
  description:
    "Replay Trader is the manual strategy tester for MetaTrader 5. Replay any date on the charts you already use, with your own indicators and your broker's prices.",
  /** Address of the store or download page. While it is empty, the last button says the download isn't available. */
  downloadUrl: "",
  /** Line above the last button, for example "$79, one payment". Empty hides it. */
  price: "",
};

export const navigation = [
  { label: "Indicators", href: "#setup" },
  { label: "Rewind", href: "#rewind" },
  { label: "News", href: "#news" },
  { label: "Report", href: "#report" },
  { label: "FAQ", href: "#faq" },
];

export interface Testimonial {
  /** Words between ** get the brand gradient. Keep it under about 90 characters. */
  quote: string;
  name: string;
  role: string;
  /** Marks an invented quote on the page. Remove it only together with a real, authorised one. */
  sample: boolean;
}

/** The first card is the wide one. An empty list hides the section. */
export const testimonials: Testimonial[] = [
  {
    quote: "I kept **my own indicators** and my broker’s prices. It felt like trading live, only **faster**.",
    name: "Rafael Moura",
    role: "Forex day trader, Brazil",
    sample: true,
  },
  {
    quote: "The report showed me **Fridays were costing me money**. I stopped trading them.",
    name: "Clara Wendt",
    role: "Gold and indices, Germany",
    sample: true,
  },
];

export const platformComparison = [
  {
    topic: "Your indicators",
    other: "Its own list. The ones you made or bought may need converting, if they can be converted.",
    replayTrader: "The ones already in your MT5, custom ones included.",
  },
  {
    topic: "The interface",
    other: "New charts, tools and shortcuts to learn before the first test.",
    replayTrader: "The chart you open every day, plus one panel.",
  },
  {
    topic: "The prices",
    other: "Usually its own data, so candles can differ from your broker's.",
    replayTrader: "Your broker's history, with its spreads and swaps.",
  },
  {
    topic: "Going live",
    other: "Back to MetaTrader, where everything looks different.",
    replayTrader: "The same chart you practised on.",
  },
];

export const details = [
  {
    title: "Any symbol your broker lists",
    text: "Forex, gold, indices, oil, stocks and crypto. Crypto keeps trading through the weekend.",
  },
  {
    title: "Limit and stop orders",
    text: "Place a pending order at the mouse price, then drag it where you want it.",
  },
  {
    title: "Exact stops at any speed",
    text: "Fast speeds draw less on the chart, but every price step is still checked for stops and targets.",
  },
  {
    title: "Partial closes and break-even",
    text: "Close half of a position with one click, or press E to move the stop to your entry.",
  },
  {
    title: "Earlier tests are kept",
    text: "Start over with new dates and the previous journal, pictures and report go to their own folder.",
  },
  {
    title: "Random start date",
    text: "Let it choose the date, so you trade what you see and not what you remember.",
  },
];

export const journalFiles = [
  {
    title: "Report",
    text: "A web page with the charts and tables. It opens in any browser, so you can send it to someone.",
  },
  {
    title: "Trades",
    text: "A spreadsheet with one row per trade: prices, size, costs, R, duration and exit reason.",
  },
  {
    title: "Years and months",
    text: "A spreadsheet with the main metrics side by side for each year, and every monthly return.",
  },
  {
    title: "Daily equity",
    text: "A spreadsheet with the account's open, high, low and close for each day.",
  },
];

/** Illustrative values: time, release, forecast, previous, actual. */
export const newsReleases = [
  {
    time: "Mon 3 Mar, 17:00",
    name: "ISM manufacturing PMI",
    forecast: "50.5",
    previous: "50.9",
    actual: "50.3",
    highImpact: false,
  },
  {
    time: "Wed 5 Mar, 15:15",
    name: "ADP employment",
    forecast: "141K",
    previous: "186K",
    actual: "77K",
    highImpact: false,
  },
  {
    time: "Thu 6 Mar, 15:15",
    name: "ECB interest rate",
    forecast: "2.65%",
    previous: "2.90%",
    actual: "2.65%",
    highImpact: true,
  },
  {
    time: "Fri 7 Mar, 15:30",
    name: "Nonfarm payrolls",
    forecast: "160K",
    previous: "143K",
    actual: "151K",
    highImpact: true,
  },
  {
    time: "Wed 12 Mar, 15:30",
    name: "Consumer prices, yearly",
    forecast: "2.9%",
    previous: "3.0%",
    actual: "2.8%",
    highImpact: true,
  },
];

export const questions = [
  {
    question: "What do I need to run it?",
    answer:
      "MetaTrader 5 on a computer and a broker account, demo included. Drag Replay Trader onto a chart, choose the dates and press play. It doesn't run in the MT5 phone app.",
  },
  {
    question: "Do I have to learn a new platform?",
    answer:
      "No. Replay Trader is one panel on a MetaTrader 5 chart. Timeframes, zoom, drawing tools and indicators work the way you're used to. You place orders from the panel, because MT5 doesn't accept trades on a replay symbol.",
  },
  {
    question: "Will my indicators work?",
    answer:
      "Yes, custom ones included, if they read candles, which is what most do. Indicators that read the live bid and ask quote get no value on a replay chart.",
  },
  {
    question: "Do I have to finish the period to see my results?",
    answer:
      "No. Press Report at any time and it's built with the trades you have so far. It also comes out on its own when the period ends.",
  },
  {
    question: "Can it place real orders by mistake?",
    answer: "No. Orders are simulated by Replay Trader and never reach your broker.",
  },
  {
    question: "How is it different from the MT5 Strategy Tester?",
    answer:
      "The Strategy Tester is built for automated strategies. Replay Trader runs on a normal chart, and you place every trade yourself.",
  },
  {
    question: "How far back can I go?",
    answer:
      "As far as your broker's history goes. In MT5's options, set the maximum bars in chart to Unlimited. With 100,000 bars, one-minute data covers about three months of forex.",
  },
  {
    question: "How does price move inside a candle?",
    answer:
      "By default it walks through the open, high, low and close of each one-minute candle. You can switch to your broker's real ticks for more detail. The first download of real ticks can take a few minutes.",
  },
];
