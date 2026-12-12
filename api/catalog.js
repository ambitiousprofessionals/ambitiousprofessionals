/* Gives the website the product changes the admin has made live. */
var fb = require('./_admin.js');

module.exports = async function (req, res) {
  res.setHeader('Cache-Control', 'public, max-age=0, s-maxage=30');
  var admin = fb.get();
  if (!admin) return res.status(503).json({ error: fb.lastError() });
  try {
    var db = admin.firestore();
    var setup = async function (name) { var s = await db.collection('setup').doc(name).get(); return (s.exists && s.data().items) || []; };
    var code = req.query && req.query.coupon;
    if (code) {   // one coupon only; never the whole list
      res.setHeader('Cache-Control', 'no-store');
      var today = new Date(Date.now() + 19800000).toISOString().slice(0, 10);   // India date
      var live = (await db.collection('published').doc('lectures').get()).data() || {};
      var shown = ((live.items || {})[req.query.p] || {}).coupons || [];
      var tsRow = (await setup('testseries')).filter(function (x) { return x.id === req.query.p; })[0];
      if (tsRow && tsRow.coupons) shown = shown.concat(tsRow.coupons);
      var c = (await setup('coupons')).filter(function (x) {
        if (x.name !== String(code).toUpperCase() || x.active === 'No' || (x.expiry && x.expiry < today)) return false;
        if (x.ctype === 'Public') return shown.indexOf(x.name) > -1;      // only on the products it was given to
        return x.applies === 'Everything' || x.applies === (req.query.for === 'ts' ? 'Test Series' : 'Lectures');
      })[0];
      return res.status(200).json({ coupon: c ? { type: c.type === 'Percentage (%)' ? 'percent' : 'flat', value: c.value } : null });
    }
    var items = {}, photos = {};
    (await admin.firestore().collection('published').get()).forEach(function (d) {
      if (d.id === 'lectures') items = d.data().items || {};
      else if (d.id.indexOf('photo-') === 0) photos[d.id.slice(6)] = d.data().data;
    });
    res.status(200).json({ items: items, photos: photos, testseries: await setup('testseries'), exams: await setup('exams'),
      publicCoupons: (await setup('coupons')).filter(function (x) { return x.ctype === 'Public' && x.active !== 'No' && (!x.expiry || x.expiry >= new Date(Date.now() + 19800000).toISOString().slice(0, 10)); })
        .reduce(function (m, x) { m[x.name] = { type: x.type === 'Percentage (%)' ? 'percent' : 'flat', value: x.value }; return m; }, {}) });
  } catch (e) { res.status(500).json({ error: e.message }); }
};
