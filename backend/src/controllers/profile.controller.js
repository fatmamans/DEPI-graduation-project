import User from '../models/User.js';
export function getProfile(req, res) { return res.json({ profile: req.user.profile }); }
export async function updateProfile(req, res, next) {
  try {
    const allowed = ['full_name','headline','email','phone','location','summary','avatar_url','social_links','skills','experiences','education','projects','services','testimonials','preferred_language','cv_path','cv_filename','cv_uploaded_at','cv_parsed_at','notification_prefs'];
    const incoming = req.body.profile || req.body;
    const current = req.user.profile?.toObject ? req.user.profile.toObject() : (req.user.profile || {});
    const profile = { ...current, ...Object.fromEntries(allowed.filter((key) => incoming[key] !== undefined).map((key) => [key, incoming[key]])) };
    const fullName = profile.full_name || req.user.fullName;
    await User.updateOne({ _id: req.user._id }, { $set: { profile, fullName } });
    return res.json({ profile });
  } catch (error) { return next(error); }
}
