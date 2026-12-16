# Yometel DPP Admin — how to build with it

The Yometel Digital Product Passport admin site: super admin, Supervisors,
working employees and consumers manage products, codes, brands, staff and
scans. React 18 + **MUI v5** with one custom theme. Style with MUI props and
the `sx` prop using theme keys; there are no utility classes. `tokens.css`
lists the same values as CSS custom properties (`--color-primary`,
`--radius-card`…) for reading or for plain CSS.

## 1. Wrap the design once in `YometelAdminProvider`

It applies the Yometel MUI theme and CSS baseline, a router context, and the
global toast / confirm popup. Without it everything renders in default MUI
blue, and `notify()` shows nothing.

```jsx
const { YometelAdminProvider, PageHeader, Button, Icons, notify } = window.YometelDppAdmin;
<YometelAdminProvider>…page…</YometelAdminProvider>
```

Feedback goes through `notify(message, 'success'|'info'|'warning'|'error')` and
`await confirmAction({ title, message, confirmText, danger })`, or a
`MessageDialog`; never `window.alert` / `confirm`.

## 2. The look (theme keys)

- **Colour: dark blue, gray, black and white only.** No red, yellow or green
  status colours: `success`, `error` and `warning` are all navy #1b4f72.
  `primary.main` #1b4f72, `primary.dark` #123a56, `primary.light` #4a96dd,
  `secondary.main` #51617a, `background.default` #eef1f5 (page canvas),
  `background.paper` #fff, `text.primary` #1c1c1e, `text.secondary` #5f6b78,
  `divider` #dfe5ec. Soft blue #e8f1fb behind icons; gray fill
  `rgba(120,120,128,0.13)` for secondary buttons and tab tracks.
- **Type: light.** System face (SF Pro on Mac, Segoe UI on Windows). Titles
  and content weight 300, never bold; buttons, tabs, chips and table heads 400.
  Body 17px (`body1`), `h5` 1.9rem, `h6` 1.35rem, `subtitle1`, `body2`, `caption`.
- **Shape:** every Card and Paper 24px corners with a soft shadow
  (`0 8px 24px rgba(31,51,97,0.08)`); dialogs 28px; inputs 14px; buttons and
  chips are pills.
- **Buttons:** one size, 44px. `variant="contained"` = the main action (blue
  gradient #2a78bd→#1b4f72); `variant="outlined"` = secondary (gray fill, no
  border); text buttons tertiary. Don't add height or fontSize to a Button.
- **Tabs:** `BarTabs` / MUI `Tabs` draw a gray pill track with the chosen tab
  in the blue gradient, white text.
- **Icons:** `Icons.<Name>` (the MUI icons the site uses: `Icons.Add`,
  `Icons.Inventory2`, `Icons.QrCode2`, `Icons.People`, `Icons.History`,
  `Icons.Dashboard`, `Icons.Visibility`, `Icons.DeleteOutline`…) and `RfidIcon`.
- MUI parts come on the same global, already themed: `Box`, `Stack`, `Grid`,
  `Typography`, `Button`, `IconButton`, `TextField`, `MenuItem`, `Card`,
  `CardContent`, `Paper`, `Chip`, `Avatar`, `Dialog`, `Tabs`, `Tab`, `Table*`,
  `List*`, `Tooltip`, `LinearProgress`, `AppBar`, `Toolbar`, `Drawer`.

## 3. Page pattern

The admin shell (left menu + blue top bar) shows the page title and a Back
button; a page never repeats its title. On a page: `PageHeader` holds the
one main button (`actions`) and the rest behind "⋯" (`moreActions`); page
tabs are `BarTabs`; search is `AskField` (type or speak); lists use
`FilterBar` + `TopPager` (count and pages at the top right); empty lists
`EmptyState`; a product or company being worked on sits in `ProductBar` /
`BrandPickerGrid` cards with a 2px navy border when chosen. Each page fits
the laptop window (about 1600×900, also 1280×720) with no scroll bar: page
long lists, move details into dialogs. Polite, short copy ("Please choose a
company."), "consumers" not "shoppers".

## 4. Where to look

`components/<Name>/README.md` has each component's props and examples;
`components/index.d.ts` is every `<Name>Props`; `components/bundle.css` and
`tokens.css` hold the styles. Product data:
`{ _id, name, model, images: [url…], brandInfo: { name } }` (see ProductBar).

## Example: a page body

```jsx
const { YometelAdminProvider, PageHeader, Box, Card, CardContent, Typography, Button, Stack, Icons, EmptyState } = window.YometelDppAdmin;
<YometelAdminProvider>
  <Box sx={{ p: 3, bgcolor: 'background.default', minHeight: '100vh' }}>
    <PageHeader title="Products"
      actions={<Button variant="contained" startIcon={<Icons.Add />}>New product</Button>} />
    <Card>
      <CardContent>
        <Stack direction="row" alignItems="center" spacing={2}>
          <Typography variant="h6" sx={{ flex: 1 }}>Camel Wool-Cashmere Overcoat</Typography>
          <Button variant="outlined" startIcon={<Icons.Visibility />}>Preview</Button>
        </Stack>
      </CardContent>
    </Card>
    <EmptyState icon={Icons.History} title="No scans this week" text="Scans by consumers will show here." compact />
  </Box>
</YometelAdminProvider>
```
