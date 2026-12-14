# Location check for inspections (30 m rule)

Goal: an inspection is accepted only when the inspector is standing next to the transformer.

The check works in two layers. Use both.

| Layer | Where | What it stops |
|---|---|---|
| 1. Portal gate | STIS portal → **Start inspection** / **Inspect** | Opening the form from the portal when the device is more than 30 m away, or when GPS accuracy is worse than 25 m |
| 2. Form rule | Survey123 form (XLSForm in Survey123 Connect) | Submitting the form from anywhere else, even when someone opens the survey link directly |

Layer 1 is already live in the portal. Layer 2 has to be added to the survey in Survey123 Connect, as described below.

---

## 1. Portal gate (done)

- Reads the device GPS (high accuracy, best fix within 15 s).
- Refuses the check when the GPS accuracy is worse than **25 m**.
- Opens the Survey123 form only when the device is within **30 m** of the transformer.
- Pre-fills the form with the same asset fields as the web map popup link (facility ID, NEDC ID, manufacturer, model, kVA, installation, age, district, governorate, flood risk), plus `asset_x`, `asset_y`, `checkin_x`, `checkin_y` and `checkin_dist_m`.

You can change the limits at the top of `assets/js/geofence.js` (`GEOFENCE_M`, `GPS_MAX_ACC_M`).

## 2. Form rule (to add in Survey123 Connect)

### a. Add fields to the Inspections table
In ArcGIS Online, open the feature layer item, go to **Data → Inspections → Fields → Add**, and add:

| Field | Type |
|---|---|
| `DIST_M` | Double |
| `GPS_ACC` | Double |

### b. Add these rows to the XLSForm (survey sheet), near the top

| type | name | label | calculation | constraint | constraint_message | appearance | bind::esri:fieldType | body::accuracyThreshold |
|---|---|---|---|---|---|---|---|---|
| hidden | asset_x | | | | | | null | |
| hidden | asset_y | | | | | | null | |
| geopoint | checkin_loc | Your current location | | `${DIST_M} <= 30 and ${GPS_ACC} <= 25` | You must be within 30 m of the transformer, with GPS accuracy of 25 m or better. | press-to-locate | null | 25 |
| decimal | GPS_ACC | GPS accuracy (m) | `pulldata("@geopoint", ${checkin_loc}, "horizontalAccuracy")` | | | | | |
| decimal | DIST_M | Distance to transformer (m) | `round(sqrt(pow((number(pulldata("@geopoint", ${checkin_loc}, "x")) - number(${asset_x})) * 111320 * cos(number(${asset_y}) * pi() div 180), 2) + pow((number(pulldata("@geopoint", ${checkin_loc}, "y")) - number(${asset_y})) * 110574, 2)), 1)` | | | | | |

Set `GPS_ACC` and `DIST_M` to **read only** (`readonly` column = `yes`).

Notes
- The constraint sits on the **geopoint** question itself. Survey123 does not enforce constraints on hidden questions.
- `bind::esri:fieldType = null` on the geopoint keeps the location out of the table's geometry. Inspections is a table, so it has no geometry. The distance and accuracy are stored in `DIST_M` and `GPS_ACC` for auditing.
- **Field app only:** you can also block a pin that the user placed by hand. Add this to the geopoint constraint: `and pulldata("@geopoint", ., "positionSourceType") >= 2`. Test it on your devices first: the values for `positionSourceType` depend on the location source.

### c. Pass the transformer location into the form from the web map
In the web map pop-up, where the Survey123 link is built, add the transformer's longitude and latitude with Arcade:

```js
var g = Geometry($feature);
var lon = g.x / 6378137 * 180 / PI;
var lat = (2 * Atan(Exp(g.y / 6378137)) - PI / 2) * 180 / PI;
return "&field:asset_x=" + Round(lon, 6) + "&field:asset_y=" + Round(lat, 6);
```

The portal's **Start inspection** button already passes these values.

## Limits to keep in mind
- Phone GPS is usually accurate to 5–15 m in open sky and worse near buildings. 30 m allows for that.
- A determined user with a location-spoofing app can fake GPS. The two layers stop casual inspections from home, and `DIST_M` / `GPS_ACC` leave an audit trail you can review.
- `asset_x` / `asset_y` arrive in the link, so someone could edit them. For a stricter setup, read the transformer location inside the form from the feature layer (a custom JavaScript function with `pulldata("@javascript")`) rather than from the link.

## Off-site demo button

When the inspector is farther than 30 m, the dialog also offers **Open off-site (demo)**. It opens the same pre-filled form for demonstrations and training, and adds `checkin_offsite=yes` together with the real `checkin_dist_m`, so an off-site record can always be told apart. Remove the button in `assets/js/geofence.js` for production use.
