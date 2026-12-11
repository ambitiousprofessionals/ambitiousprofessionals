/* Gives the website the product changes the admin has made live. */
var fb = require('./_admin.js');

module.exports = async function (req, res) {
  res.setHeader('Cache-Control', 'public, max-age=0, s-maxage=30');
  var admin = fb.get();
  if (!admin) return res.status(503).json({ error: fb.lastError() });
  try {
    var snap = await admin.firestore().collection('published').doc('lectures').get();
    res.status(200).json({ items: (snap.exists && snap.data().items) || {} });
  } catch (e) { res.status(500).json({ error: e.message }); }
};
