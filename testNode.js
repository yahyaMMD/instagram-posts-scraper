require('ts-node/register');

(async () => {
  const { scrapePostsByTime } = require('./lib/instagram');
  console.log('calling');
  try {
    const posts = await scrapePostsByTime(['47972691191', '25025320'], 24);
    console.log('returned', posts.length);
    console.log(posts.slice(0, 3));
  } catch (err) {
    console.error('error', err);
  }
})();
