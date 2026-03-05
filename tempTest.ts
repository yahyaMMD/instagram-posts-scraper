import { scrapePostsByTime } from './lib/instagram';

(async () => {
  try {
    console.log('calling');
    const posts = await scrapePostsByTime(['instagram'], 24);
    console.log('posts length', posts.length);
    console.log(posts.slice(0,5));
  } catch (err) {
    console.error('error', err);
  }
})();
