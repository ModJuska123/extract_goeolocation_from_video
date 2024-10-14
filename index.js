const puppeteer = require('puppeteer');

(async () => {
  try {
    const browser = await puppeteer.launch({
      headless: false,
      executablePath: 'C:\\Program Files\\Google\\Chrome\\Application\\chrome.exe',
      defaultViewport: null,
      args: ['--start-maximized']
    });

    const page = await browser.newPage();

    // Open the video URL
    await page.goto('https://www.youtube.com/watch?v=VLVdDGM3qck', { waitUntil: 'networkidle2' });

    // Extract the title
    const title = await page.$eval('h1.title', el => el.innerText).catch(() => 'Pavadinimas nepasiekiamas');
    console.log(`Pavadinimas: ${title}`);

    // Extract the description
    const description = await page.$eval('#description yt-formatted-string', el => el.innerText).catch(() => 'Aprašymas nepasiekiamas');
    console.log(`Aprašymas: ${description}`);

    // Extract the geographical location (this might not be available on every video)
    const location = await page.$eval('span[location]', el => el.innerText).catch(() => 'Vieta nepasiekiama');
    console.log(`Vieta: ${location}`);

    await browser.close();
  } catch (error) {
    console.error('Klaida:', error);
  }
})();
