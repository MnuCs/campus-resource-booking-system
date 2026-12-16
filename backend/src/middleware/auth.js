const jwt = require('jsonwebtoken');
function authenticate(req, res, next) {
  const header = req.headers.authorization; //get the authorization header
  if ( !header || !header.startsWith('Bearer ')) { //check if it exists and starts with Bearer
    return res.status(401).json({message: 'Not logged in' });
  }
  const token = header.split(' ')[1]; //get the token part
  try {
    req.user = jwt.verify(token, process.env.JWT_SECRET, { algorithms: ['HS256'] }); //decode {id, role}
    next();
  } catch (err) {
    return res.status(401).json({ message: 'Invalid or expired token' }); //bad token
  }
}

function authorize(...roles) {  //checks if the user has an allowed role
  return (req, res, next) => {
    if (! roles.includes(req.user.role)){
      return res.status(403).json ({ message: 'Access denied' }); //user role not allowed
    }
    next();
  };
}

module.exports = { authenticate, authorize }; //export both functions