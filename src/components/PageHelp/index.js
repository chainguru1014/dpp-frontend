import React, { useState } from 'react';
import { Box, Button, IconButton, Popover, Typography } from '@mui/material';
import HelpOutlineIcon from '@mui/icons-material/HelpOutline';
import CloseIcon from '@mui/icons-material/Close';

// What each page is for and how to use it, in two or three plain sentences.
// Keyed by the page name used in pages/index.js. `role` entries override the
// default text for a consumer ('appUser').
const PAGE_HELP = {
  dashboard: {
    title: 'Analytics dashboard',
    text: 'All your figures in detail: scan trends, scans by country and category, traceability and the detailed tables. Type or say what to show in the box at the top, for example “knitwear in Germany”.',
    appUser: 'Your products and the codes you have scanned, at a glance.',
  },
  products: {
    title: 'Products',
    text: 'Every product you have. Click one to see its details, then preview its page, edit it, or create its codes (editing needs a Supervisor or the company account). “New product” adds one; the ⋯ button has Import and Export for working with many products in a spreadsheet.',
    appUser: 'The products you own. Click one to see its details and its ownership history.',
  },
  brand: {
    title: 'Company profile',
    text: 'Your company on Yometel. “Brand” is what consumers see on every product: the name, tagline, description, website, logo and cover photo; a change reaches every product page when you save. “Company account” shows your industry, Supervisor email and staff email domain (Yometel sets those). The buttons at the top open your Workflows (the steps your staff choose from in the app, for example “Receiving: Frankfurt DC”) and your Employees.',
    admin: 'One company. “Brand” is what its consumers see on every product: the name, tagline, description, website, logo and cover photo. “Company account” is its industry, Supervisor email and staff email domain. The buttons at the top open its Products, Workflows and Employees; “Change company” goes back to all companies.',
  },
  newProduct: {
    title: 'Product window',
    text: 'To add a product you only need its name, category, a photo and your brand. Step 4 holds repair, resale, rental and recycling: switch on what you offer and say how it works. Everything else can be added later: the Passport score shows what is still missing, and each missing item is a link to where it goes.',
  },
  generateCode: {
    title: 'Generate codes',
    text: 'Choose a product, pick a code type, say how many you need and press Create. Then press Print to download them as a PDF. Each code is unique and opens that product’s page when scanned.',
    admin: 'Choose a product and a code type to see the codes its company has created and whether they have been printed. You can view and copy them; only the company’s Supervisor can create, print or remove codes.',
  },
  itemSearch: {
    title: 'Product analysis',
    text: 'Click a product to see everything recorded for it: scans, work steps your employees recorded and changes of owner, with a map of where they happened. It also shows the lifecycle you entered for the product (materials, where it was made, shipping) on the same map. To look up one item, type its code or tag number and press “Find code”.',
  },
  security: {
    title: 'Scans and security: suspected copies',
    text: 'Shows codes that behave like copies, for example one scanned in two distant places minutes apart. Location can be wrong (a VPN, for instance), so look at the code’s history first. “Mark as suspected copy” warns everyone who scans that code.',
  },
  serviceRequests: {
    title: 'Repair, resell, recycle',
    text: 'Requests consumers sent from the app for repair, resale, rental or recycling. Press “Answer” to accept, decline or complete one and to write the consumer a message; they are notified each time. Consumers can only send a request for a service you switched on in the product (step 4, “Repair & disposal”).',
  },
  history: {
    title: 'Scans and security',
    text: '“All scans” lists every scan of your product codes, newest first; type or say what to show in the box at the top, for example “failed checks in Germany”. “Suspected copies” shows codes that behave like copies.',
    appUser: 'Every product code you have scanned, newest first.',
  },
  captureHistory: {
    title: 'Staff scan records',
    text: 'The work steps your employees recorded in the mobile app (receiving, packing and so on), per person. Type or say a person or dates in the box at the top; a flagged entry is one the app marked for review.',
  },
  lca: {
    title: 'Sustainability: life cycle',
    text: 'Life Cycle Assessment: each product along its five stages — materials, manufacture, transport, use and end of life. Choose a product to see its stages; “Add missing information” opens the product to fill the gaps.',
  },
  esg: {
    title: 'Sustainability: ESG',
    text: 'Each product’s Environmental (carbon footprint, impact figures), Social (certifications, known suppliers) and Governance (traceable codes, passport completeness) information. Click a product in the list to see it.',
  },
  companies: {
    title: 'Companies',
    text: 'Every company on Yometel, as cards. Each company has one brand: the name and look its consumers see. “Add company” creates the company, its brand and its Supervisor account for the email you enter; the Supervisor then finishes the brand. Click a company to change its brand and account, and to open its workflows and employees.',
  },
  employeeAuditLog: {
    title: 'Employees',
    text: 'The people who can sign in for your company. Add someone with their work email; they sign in to the mobile app with a code sent to that address. “Sign-in history” shows who signed in and when.',
    admin: 'Choose a company to see the people who can sign in for it. Add someone with their work email; they sign in to the mobile app with a code sent to that address. “Sign-in history” shows who signed in and when. “Change company” shows another company.',
  },
  processSteps: {
    title: 'Workflows',
    text: 'The steps staff choose from when they open the app (Select workflow), for example “Receiving: Frankfurt DC”. Each has a place and a step type; you can have 1 to 18, in the order shown. Open them with the Workflows button on the Company profile page (the Yometel admin opens the company on Companies first).',
  },
  shipmentInspection: {
    title: 'Shipments',
    text: 'Make a list of the items a shipment should hold, then check the RFID tags read at the gate against it: what arrived, what is missing and what was not expected.',
  },
  rfidScan: {
    title: 'RFID scanning',
    text: 'Read RFID tags with a reader connected to this computer. Each tag read shows the product it belongs to. Only in the desktop app.',
  },
  users: {
    title: 'Consumers',
    text: 'People who use the Yometel DPP consumer app. Search for someone to correct their details or remove their account.',
  },
  notifications: {
    title: 'Announcements',
    text: 'Messages sent to every consumer in the app, such as new features or service notices. Turn one off to hide it without deleting it.',
  },
  allNotifications: {
    title: 'Notifications',
    text: 'Messages for you, such as ownership transfer requests. New ones are marked NEW; click one to open it.',
  },
  recommendations: {
    title: 'AI recommendations',
    text: 'What your consumers get, on one page. Type or say what a consumer wants (“A warm coat under €700”), or tap the choices: the picks below update at once, each with its match and why. Questions (“What is it made of?”) are answered by the product assistant in the same place.',
    appUser: 'Products picked for you, based on what you scan and like.',
  },
  chat: {
    title: 'AI recommendations',
    text: 'What your consumers get, on one page. Type or say what a consumer wants, or tap the choices: the picks update at once. Questions are answered by the product assistant in the same place.',
    appUser: 'Ask about a product: materials, care, where it was made, or where to buy. Answers come from an AI assistant.',
  },
  profile: {
    title: 'My profile',
    text: 'Your account details. You sign in with a code sent to the email shown here.',
  },
};

// The Help button in the top bar (it used to float over the bottom right
// corner, where it covered buttons such as Save). Opens a short explanation
// of the page you are on.
export default function PageHelp({ page, isAppUser = false, isAdmin = false }) {
  const [anchor, setAnchor] = useState(null);
  const entry = PAGE_HELP[page];
  if (!entry) return null;
  const text = (isAppUser && entry.appUser) || (isAdmin && entry.admin) || entry.text;

  return (
    <>
      <Button
        color="inherit"
        aria-label={`Help for ${entry.title}`}
        aria-haspopup="dialog"
        onClick={(e) => setAnchor(e.currentTarget)}
        startIcon={<HelpOutlineIcon />}
        sx={{
          color: '#1c1c1e', textTransform: 'none', fontWeight: 300, px: 1.5, minHeight: 42, borderRadius: '21px', minWidth: 0, flexShrink: 0,
          '& .MuiButton-startIcon': { mr: { xs: 0, sm: 0.75 } },
          '&:hover': { bgcolor: 'rgba(120,120,128,0.1)' },
        }}
      >
        <Box component="span" sx={{ display: { xs: 'none', sm: 'inline' } }}>Help</Box>
      </Button>
      <Popover
        open={Boolean(anchor)}
        anchorEl={anchor}
        onClose={() => setAnchor(null)}
        anchorOrigin={{ vertical: 'bottom', horizontal: 'right' }}
        transformOrigin={{ vertical: 'top', horizontal: 'right' }}
        slotProps={{ paper: { sx: { width: 380, maxWidth: 'calc(100vw - 32px)', p: 2.5, mt: 1 } } }}
      >
        <Box sx={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', gap: 1, mb: 1 }}>
          <Typography variant="h6" component="h2">{entry.title}</Typography>
          <IconButton size="small" onClick={() => setAnchor(null)} aria-label="Close help"><CloseIcon /></IconButton>
        </Box>
        <Typography>{text}</Typography>
      </Popover>
    </>
  );
}
