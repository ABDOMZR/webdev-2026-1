export function notFound(req, res) {
  return res.status(404).json({ message: 'Route introuvable' });
}

export function errorHandler(err, req, res, next) {
  if (err.type === 'entity.parse.failed') {
    return res.status(400).json({ message: 'JSON invalide' });
  }
  if (err.name === 'CastError') {
    return res.status(400).json({ message: `Valeur invalide pour ${err.path}` });
  }
  if (err.name === 'ValidationError') {
    return res.status(400).json({
      message: 'DonnÃ©es invalides',
      details: Object.values(err.errors).map((e) => e.message)
    });
  }
  if (err.code === 11000) {
    const fields = Object.keys(err.keyPattern ?? {}).join(', ');
    return res.status(409).json({ message: `Valeur dÃ©jÃ  utilisÃ©e : ${fields}` });
  }
  if (err.status) {
    return res.status(err.status).json({ message: err.message });
  }
  console.error(err);
  return res.status(500).json({ message: 'Erreur serveur' });
}
