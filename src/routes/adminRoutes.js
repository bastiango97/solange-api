const express = require('express');
const { adminLogin, adminRegister } = require('../controllers/adminController');
const verifyToken = require('../middlewares/verifyToken');
const verifyAdmin = require('../middlewares/verifyAdmin');

const router = express.Router();

router.post('/login', adminLogin);
router.post('/register', verifyToken, verifyAdmin, adminRegister);

module.exports = router;
