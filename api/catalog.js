/* Gives the website the product changes the admin has made live. */
var fb = require('./_admin.js');

module.exports = async function (req, res) {
  res.setHeader('Cache-Control', 'public, max-age=0, s-maxage=30');
  var admin = fb.get();
  if (!admin) return res.status(503).json({ error: fb.lastError() });
  try {
    var items = {}, photos = {};
    (await admin.firestore().collection('published').get()).forEach(function (d) {
      if (d.id === 'lectures') items = d.data().items || {};
      else if (d.id.indexOf('photo-') === 0) photos[d.id.slice(6)] = d.data().data;
    });
    res.status(200).json({ items: items, photos: photos });
  } catch (e) { res.status(500).json({ error: e.message }); }
};
