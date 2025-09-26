const express = require('express');
const router = express.Router();

let whatsappStatus = {
    isActive: false,
    lastActivity: null,
    controlledBy: "System"
};

router.get('/', (req, res) => {
    res.send(/* mesmo HTML do exemplo anterior */);
});

router.post('/toggle-status', (req, res) => {
    whatsappStatus.isActive = !whatsappStatus.isActive;
    whatsappStatus.lastActivity = new Date().toISOString();
    res.json(whatsappStatus);
});

module.exports = router;