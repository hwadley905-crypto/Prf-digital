# Practice PRF v24.5.0 | Browser and iPad Test Checklist

**Purpose:** Manual acceptance test for the training simulator. This is not clinical validation or evidence of compliance with WMAS systems.

## Test record
- Tester: ____________________
- Date/time: ____________________
- Version displayed: ____________________ (expected v24.5.0)
- Device and OS: ____________________
- Browser and version: ____________________
- Screen orientation/size: ____________________
- Test case ID: ____________________

**Result key:** Pass / Fail / Not tested / Not applicable. Record evidence (screenshot, steps, error text) for every failure.

## Recommended test matrix
| Environment | Result | Notes |
|---|---|---|
| Windows 11, Microsoft Edge (latest available) | [ ] | |
| Windows 11, Google Chrome (latest available) | [ ] | |
| macOS, Safari (if available) | [ ] | |
| iPadOS, Safari, portrait | [ ] | |
| iPadOS, Safari, landscape | [ ] | |
| iPadOS, Chrome (if available) | [ ] | |

## 1. Launch, navigation and layout
- [ ] All three release files load together; version badge displays **v24.5.0** and no version mismatch warning appears.
- [ ] Startup Yes / Create new case / Open previous JSON work, with missing audio handled gracefully.
- [ ] Every left navigation tile opens the intended page, including History and COI.
- [ ] Navigation icons and folded-page indicators fit tiles without clipping.
- [ ] Patient button returns to the main Patient page from Next of Kin, Social and Consent.
- [ ] Scrolling, tapping, keyboard focus and browser back/forward do not trap the user.
- [ ] No horizontal page overflow at iPad portrait width or 320 px narrow layout (tables may scroll within their containers).

## 2. Patient and choice screens
- [ ] Date-of-birth picker opens; age is correct before/after birthday and for leap-year dates; future DOB is rejected or left blank.
- [ ] GP History button appears immediately below NHS number; GP History access and close work, and its content is excluded from overview/print.
- [ ] Next of Kin opens a separate page; add/edit/remove contacts and return to Patient work.
- [ ] Social opens a separate page; EDI, safeguarding and support sections can be opened and closed.
- [ ] Hoarding, ethnicity, frailty, support and other eligible select fields open full-screen rounded choices, not native dropdowns.
- [ ] Choice descriptions are legible; frailty screen displays Clinical Frailty Scale reference image from assets.
- [ ] Red X closes choices without changing an unselected value; chosen value persists after save/reload.
- [ ] Folded-page symbols appear on populated subpage buttons and disappear when all content is removed.

## 3. Consent and capacity
- [ ] Consent opens a separate page with **Treat with consent** and **Assess capacity / best interests**.
- [ ] Treat with consent records the choice; capacity option opens assessment page with a return control.
- [ ] Yes/No/Unable to assess choices use selectable tiles where configured, and responses persist.
- [ ] Capacity notes, outcome and best-interest rationale appear in saved case and overview.

## 4. Drugs and signatures
- [ ] Drug list displays date, time and drug, with magnifier at start of each row.
- [ ] Tapping a drug row opens the correct administration record and preserves edits.
- [ ] JRCALC, repeated dose, dose units and other selection fields use choice tiles as configured.
- [ ] Dose number and dose unit (mg, mcg, g, mL, etc.) save independently.
- [ ] Missing mandatory drug values cause a **red** row; complete record including signature becomes **green**.
- [ ] Large signature canvas opens, accepts mouse and Apple Pencil/finger input, clears, closes and saves.
- [ ] Signature is restored after save/reload; empty/cleared signature does not count as signed.
- [ ] Allergies banner reflects Patient allergies; unknown status is visibly distinguished from no known allergies.
- [ ] Folded-page marker appears for populated drug records and clears when emptied/deleted.

## 5. ALS, disposition and attachments
- [ ] Both ALS guideline buttons open the intended local PDFs (when assets are present).
- [ ] Red X closes the guideline and returns to ALS Event Record without trapping navigation.
- [ ] Disposition initially shows conveyance vs non-conveyance; selecting each reveals only its relevant form.
- [ ] Conveyance requires destination, receiving service/department, handover identity and signature; missing items are flagged in Case Overview.
- [ ] Non-conveyance requires patient signature and VNR/discharge-form attachment; missing items are flagged.
- [ ] VNR accepts image/PDF within configured size limit, previews supported files, allows removal, and persists after save/reload.
- [ ] Signature canvas works on iPad with touch and Apple Pencil; scrolling does not draw unintended strokes.
- [ ] Clinician sign-off page opens and closes; existing clinician signatures remain intact.

## 6. Case Overview, save, print and recovery
- [ ] Case Overview is scrollable and A4-like in the main content area.
- [ ] It includes entered patient, history, COI, observations, medications, disposition and signature data.
- [ ] Attached secondary/care/VNR images display; PDF preview or clear fallback appears for PDF attachments.
- [ ] **GP History details do not appear** in Case Overview, printed output or PDF save.
- [ ] Print / Save PDF has readable page breaks, no clipped fields, and images/signatures are visible.
- [ ] Save Case, Open Case and Export JSON retain all entered fields, choices, signatures and attachments.
- [ ] Reopen exported JSON in a fresh browser session; compare against the original case.
- [ ] Browser reload and background/foreground switching on iPad do not silently lose data.
- [ ] Oversized attachments or full browser storage produce a clear warning; existing data is not overwritten.
- [ ] New Case does not inherit patient data, images or signatures from the prior case.

## 7. Light/dark and accessibility
- [ ] Light and dark mode toggle works and persists after reload.
- [ ] Dark grey surfaces have clear outer field borders without distracting double input borders.
- [ ] Text, labels, red warnings, green complete states and choice tiles remain legible in both modes.
- [ ] All close buttons are reachable by touch and keyboard; Escape closes applicable dialogs.
- [ ] Inputs have discernible labels; focus is visible; 200% zoom remains usable.
- [ ] iPad portrait/landscape rotation while a choice screen, PDF or signature is open does not lose data.

## 8. Failure log
| ID | Device/browser | Steps to reproduce | Expected | Actual | Severity | Retest |
|---|---|---|---|---|---|---|
| 01 | | | | | | |
| 02 | | | | | | |
| 03 | | | | | | |
| 04 | | | | | | |

## Release decision
- [ ] All critical workflows pass on at least one desktop browser and iPad Safari.
- [ ] No data loss, incorrect patient association, missing signature, or GP History disclosure.
- [ ] Any known limitations are documented.

**Outcome:** [ ] Pass  [ ] Pass with limitations  [ ] Fail  [ ] Not yet tested

Tester signature/name: ____________________    Date: ____________________

**Safety note:** Use fictitious patient data only. This is a practice application and must not be used for live clinical documentation or treatment decisions.
