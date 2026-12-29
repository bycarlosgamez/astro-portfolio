---
title: 'A design system teams can build with'
subtitle: 'How I structured the tokens, designed the components and got them into a first product.'
finding: 'Teams kept rebuilding the same pieces by hand. I led one shared system for them: tokens, components and documentation. With it, we built the complete demo for a new project, about 20 screens, in two weeks.'
poster: '../../assets/images/case-study/cs-hero-screen.webp'
posterPhone: '../../assets/images/case-study/cs-hero-screen-phone.webp'
posterAlt: 'A projects page with a filter bar above a table, and a status chip in each row.'
posterCaption: 'An example screen, built only with the library’s components. The interface is in Spanish, so the screenshots are too.'
order: 1
role: 'Design system lead, design and engineering'
team: 'Me, with 2 contributing engineers'
tldr:
  - label: 'Result'
    text: 'With the system, we built the complete demo for a new project, about 20 screens, in two weeks. It’s also in use in a first product.'
  - label: 'Tokens'
    text: 'Every colour role has a name and a job, so one change reaches all the components that use it.'
  - label: 'Components'
    text: '71 components: 53 built, 15 designed and 3 retired. Data table and Form show what I tried and what I rejected.'
  - label: 'Quality'
    text: 'A component is only Ready after 14 checks across design, code and documentation. At the start none passed. Now most do.'
  - label: 'AI'
    text: 'It helps build the system. I approve each brief, review the work and publish it.'
stack: 'Figma · Design tokens · React + MUI · Storybook · Claude Code'
---

## Background

<dl class="cs-answers">
  <div>
    <dt>The symptom</dt>
    <dd>The products had looked dated for years, and each app had its own menu.</dd>
  </div>
  <div>
    <dt>What it cost</dt>
    <dd>Teams kept rebuilding the same pieces. One product alone had about eight filter views and nine search boxes, all made by hand.</dd>
  </div>
  <div>
    <dt>Why now</dt>
    <dd>The company was growing and planning new products. The interface and the developer experience weren’t ready for them.</dd>
  </div>
</dl>

## Design tokens

A design token is a design decision with a name, such as “the border of a field”. Components use the name instead of the colour itself.

### The structure

<div data-tokens></div>

### Why it’s set up this way

<dl class="cs-overview cs-overview--wide">
  <div>
    <dt>Shared, not one per component</dt>
    <dd>Fields, selects and buttons use the same border role. That means fewer tokens to learn, and a consistent look.</dd>
  </div>
  <div>
    <dt>One fix reaches everything</dt>
    <dd>Change a role once, and every component that uses it changes too.</dd>
  </div>
  <div>
    <dt>Dark mode is built in</dt>
    <dd>The names stay the same. Only the colours behind them change.</dd>
  </div>
</dl>

### The story of two tokens

#### A border you can see

<dl class="cs-token">
  <div><dt>Value</dt><dd><i style="background:#6e7465"></i>gray/600 in light, gray/400 in dark</dd></div>
  <div><dt>Token</dt><dd><code>border.control</code></dd></div>
  <div><dt>Where it’s used</dt><dd>Fields, outlined buttons, icon buttons and the selected segment</dd></div>
  <div><dt>Why</dt><dd>Fields had a faint default border, and outlined buttons borrowed a colour meant for hover. This token replaced both. On white, the contrast of field borders went from 1.73:1 to 4.83:1. The minimum is 3:1.</dd></div>
</dl>

![A text field, select, autocomplete, search field, outlined button, icon button and segmented control in a row, in light mode above and dark mode below, all with the same border colour.](../../assets/images/case-study/cs-border-control.webp)
![A text field, select, autocomplete, search field, outlined button, icon button and segmented control, all with the same border colour.](../../assets/images/case-study/cs-border-control-phone.webp)
*All these borders come from one token.*

#### Text you can read on green

<dl class="cs-token">
  <div><dt>Value</dt><dd><i style="background:#1a2a02"></i>brand green/950 in light and dark</dd></div>
  <div><dt>Token</dt><dd><code>content.on-brand</code></dd></div>
  <div><dt>Where it’s used</dt><dd>Main buttons, checkboxes, radios, switches and avatars</dd></div>
  <div><dt>Why</dt><dd>Light text was hard to read on the green. On avatars, contrast went from 2.01:1 to 7.60:1. The minimum is 4.5:1.</dd></div>
</dl>

![A green button, a ticked checkbox, a selected radio button, a switch and four avatars. Everything on the green is the same very dark green.](../../assets/images/case-study/cs-on-brand.webp)
![A green button, four avatars, a ticked checkbox, a selected radio button and a switch. Everything on the green is the same very dark green.](../../assets/images/case-study/cs-on-brand-phone.webp)
*Anything that sits on the brand green uses this one dark green.*

### Where I pivoted

<dl class="cs-overview cs-overview--wide">
  <div>
    <dt>One name, two meanings</dt>
    <dd>The same token meant light text in Figma and dark text in code. I split it into two tokens, each with one meaning.</dd>
  </div>
  <div>
    <dt>A hover that hid the chips</dt>
    <dd>Chips disappeared when you hovered over a table row, because both were the same colour. Rows now have a hover token of their own.</dd>
  </div>
  <div>
    <dt>Too many colours to choose from</dt>
    <dd>No library component used 20 of the 107 colour roles. We kept 8, each with a written reason, and are retiring the other 12.</dd>
  </div>
</dl>

### What was difficult

Keeping Figma and the code the same. The first full comparison found 13 borders that were too pale in the code, and 8 dark backgrounds that were out of date in Figma. How we keep them the same now is in [Design, code and AI](#design-code-and-ai).

We also considered the new standard format for token files. The documentation we were building didn’t need it, so we left it for later.

### What I’d do differently

I’d name colours by their job from the first day, and compare Figma with the code automatically from the first release. We added both later.

### One responsive example

The same form in a wide window and on a phone. Two columns become one, and only the space around the form gets smaller.

<div class="cs-responsive">
<section>
<div class="cs-responsive__shot">

![A new project form in a wide window, with its fields in two columns.](../../assets/images/case-study/cs-responsive-wide.webp)

<div class="cs-frames" aria-hidden="true"><span class="cs-frame is-zone is-start" style="left:3.97%;top:4.93%;width:3.85%;height:90.15%"><b>1</b></span><span class="cs-frame is-zone is-start" style="left:48.56%;top:17.46%;width:2.88%;height:26.27%"><b>2</b></span><span class="cs-frame " style="left:7.57%;top:38.06%;width:41.23%;height:5.97%"><b>3</b></span></div>
</div>
<h4>Wide window</h4>
</section>
<section>
<div class="cs-responsive__shot">

![The same form on a phone, with its fields in one column.](../../assets/images/case-study/cs-responsive-narrow.webp)

<div class="cs-frames" aria-hidden="true"><span class="cs-frame is-zone is-start" style="left:4.36%;top:1.89%;width:4.10%;height:96.22%"><b>1</b></span><span class="cs-frame is-zone" style="left:8.46%;top:18.11%;width:83.08%;height:2.67%"><b>2</b></span><span class="cs-frame " style="left:7.95%;top:36.11%;width:84.10%;height:4.44%"><b>3</b></span></div>
</div>
<h4>Phone</h4>
</section>
</div>

<div>

| Size | Wide window | Phone |
| --- | --- | --- |
| 1. Space around the form | 32 px | **16 px** |
| 2. Space between fields | 24 px | 24 px |
| 3. Field height | 36 px | 36 px |

</div>

The spaces are steps on the spacing scale above. Breakpoints aren’t tokens yet: the library uses the defaults of MUI, the React library we build on.

## Components

First, a map of everything in the library. Then two components in detail: [Data table](#data-table) and [Form](#form).

### The map

The system has 71 components: 53 are built, 9 of them still in review, 15 are designed but not built yet, and 3 are retired. Open any one to see the parts it’s made of. Product kits are components made for a single product.

Small pieces are shared. Icon button is used inside 11 other components, and Button inside 6.

<div data-components></div>

### Data table

A list of records that people can sort, page through and act on. It brings many parts of the system together: chips, buttons, messages and highlighted rows.

#### What it’s made of

This is the default. The product brings the data, and the table draws it.

<div class="cs-anatomy">
<div class="cs-anatomy__wide">

![A table of projects with a sorted name column, a status chip and a menu button in each row, a red row, an orange row, and numbered page buttons.](../../assets/images/case-study/cs-table-parts.webp)

<div class="cs-frames" aria-hidden="true"><span class="cs-frame is-start" style="left:3.88%;top:7.96%;width:92.23%;height:84.08%"><b>1</b></span><span class="cs-frame" style="left:5.34%;top:9.95%;width:11.89%;height:5.97%"><b>2</b></span><span class="cs-frame" style="left:35.98%;top:20.27%;width:7.40%;height:7.46%"><b>3</b></span><span class="cs-frame" style="left:86.53%;top:20.40%;width:3.40%;height:6.97%"><b>4</b></span><span class="cs-frame" style="left:4.00%;top:29.98%;width:91.99%;height:12.19%"><b>5</b></span><span class="cs-frame" style="left:5.34%;top:81.84%;width:8.31%;height:6.97%"><b>6</b></span><span class="cs-frame" style="left:74.64%;top:81.09%;width:19.78%;height:8.46%"><b>7</b></span></div>
</div>
<div class="cs-anatomy__phone">

![A table of projects with a sorted name column, a status chip and a menu button in each row, a red row, an orange row, and numbered page buttons.](../../assets/images/case-study/cs-table-parts-phone.webp)

<div class="cs-frames" aria-hidden="true"><span class="cs-frame is-start" style="left:8.21%;top:7.58%;width:83.59%;height:84.83%"><b>1</b></span><span class="cs-frame" style="left:11.28%;top:9.48%;width:25.13%;height:5.69%"><b>2</b></span><span class="cs-frame" style="left:51.28%;top:19.31%;width:15.64%;height:7.11%"><b>3</b></span><span class="cs-frame" style="left:80.26%;top:19.43%;width:7.18%;height:6.64%"><b>4</b></span><span class="cs-frame" style="left:8.46%;top:28.55%;width:83.08%;height:11.61%"><b>5</b></span><span class="cs-frame" style="left:11.28%;top:82.70%;width:17.56%;height:6.64%"><b>6</b></span><span class="cs-frame" style="left:46.67%;top:81.99%;width:41.79%;height:8.06%"><b>7</b></span></div>
</div>
<ol>
  <li><strong>Surface</strong> Holds everything. Its border is optional.</li>
  <li><strong>Sort label</strong> Shows the order. The product decides how to sort.</li>
  <li><strong>Chip</strong> The status, always in words.</li>
  <li><strong>Icon button</strong> Opens the actions for one row.</li>
  <li><strong>Row</strong> Can turn orange or red when it needs attention.</li>
  <li><strong>Count</strong> Which rows you’re seeing, and how many there are.</li>
  <li><strong>Page buttons</strong> Only the current page is green.</li>
</ol>
</div>

#### What I looked at

<dl class="cs-overview cs-overview--wide">
  <div>
    <dt>MUI’s table</dt>
    <dd><strong>Kept</strong> its parts, its page counting and its accessibility. <strong>Changed</strong> its page buttons, because our design uses numbers.</dd>
  </div>
  <div>
    <dt>TanStack Table</dt>
    <dd><strong>Kept</strong> its sorting, columns and pages. That way, our table only has to look right and behave well.</dd>
  </div>
  <div>
    <dt>shadcn/ui</dt>
    <dd><strong>Liked</strong> how easily its parts combine, and how clear its documentation is. Its data table is built on TanStack Table too.</dd>
  </div>
  <div>
    <dt>Atlassian and Adobe Spectrum</dt>
    <dd><strong>Left</strong> their separate badge for showing a status. It’s a cleaner split, but we’d have had to replace about 40 status chips. We kept one chip, with rules for when it shows a status and when it can be clicked.</dd>
  </div>
</dl>

#### Variants

<section class="cs-variant">
<div class="cs-anatomy">
<div class="cs-anatomy__wide">

![A table without a border, inside a card titled “Proyectos del equipo”.](../../assets/images/case-study/cs-dt-plain.webp)

<div class="cs-frames" aria-hidden="true"><span class="cs-frame" style="left:5.71%;top:10.29%;width:31.43%;height:7.65%"><b>1</b></span><span class="cs-frame" style="left:6.25%;top:19.12%;width:87.50%;height:68.24%"><b>2</b></span></div>
</div>
<div class="cs-anatomy__phone">

![A table without a border, inside a card titled “Proyectos del equipo”.](../../assets/images/case-study/cs-dt-plain-phone.webp)

<div class="cs-frames" aria-hidden="true"><span class="cs-frame" style="left:8.74%;top:8.61%;width:49.18%;height:6.84%"><b>1</b></span><span class="cs-frame" style="left:9.56%;top:16.71%;width:80.87%;height:75.95%"><b>2</b></span></div>
</div>
</div>
<div class="cs-variant__text">
<h5>Plain</h5>
<ol>
  <li><strong>The card:</strong> brings its own title and border.</li>
  <li><strong>The table:</strong> has no border, so there’s only one box around it.</li>
</ol>
<p><strong>What it’s used for</strong> Tables that already sit inside a card.</p>
<p><strong>Why it’s a variant</strong> Before this, removing the border meant overriding the styles by hand. An engineer added it as an option.</p>
</div>
</section>
<section class="cs-variant">
<div class="cs-anatomy">
<div class="cs-anatomy__wide">

![A table with a red row marked “Retrasado” and an orange row marked “En pausa”.](../../assets/images/case-study/cs-dt-tones.webp)

<div class="cs-frames" aria-hidden="true"><span class="cs-frame is-start" style="left:3.04%;top:32.52%;width:2.50%;height:15.81%"><b>1</b></span><span class="cs-frame" style="left:51.79%;top:35.87%;width:15.00%;height:9.73%"><b>2</b></span><span class="cs-frame" style="left:3.39%;top:47.87%;width:93.21%;height:15.20%"><b>3</b></span></div>
</div>
<div class="cs-anatomy__phone">

![A table with a red row marked “Retrasado” and an orange row marked “En pausa”.](../../assets/images/case-study/cs-dt-tones-phone.webp)

<div class="cs-frames" aria-hidden="true"><span class="cs-frame is-start" style="left:4.64%;top:33.25%;width:3.83%;height:18.31%"><b>1</b></span><span class="cs-frame" style="left:51.09%;top:38.44%;width:22.95%;height:8.31%"><b>2</b></span><span class="cs-frame" style="left:5.19%;top:51.17%;width:89.62%;height:12.86%"><b>3</b></span></div>
</div>
</div>
<div class="cs-variant__text">
<h5>Highlighted rows</h5>
<ol>
  <li><strong>Edge:</strong> a strong line that’s easy to spot while scrolling.</li>
  <li><strong>Status:</strong> the reason is always written, so colour is never the only signal.</li>
  <li><strong>Tint:</strong> it comes from tokens, so it works in dark mode too.</li>
</ol>
<p><strong>What it’s used for</strong> Rows that need attention, such as a late or paused project.</p>
<p><strong>Why it’s a variant</strong> An engineer proposed it. In the review I replaced the hand-picked colours with tokens, which made the edge easier to see in dark mode.</p>
</div>
</section>
<section class="cs-variant">
<div class="cs-anatomy">
<div class="cs-anatomy__wide">

![A table with one row under the pointer, in light grey, and one row with a green keyboard outline.](../../assets/images/case-study/cs-dt-clickable.webp)

<div class="cs-frames" aria-hidden="true"><span class="cs-frame is-start" style="left:3.39%;top:32.98%;width:93.21%;height:14.89%"><b>1</b></span><span class="cs-frame is-dot" style="left:3.21%;top:47.57%;width:93.57%;height:15.50%"><b>2</b></span><span class="cs-frame" style="left:82.41%;top:65.65%;width:5.36%;height:9.12%"><b>3</b></span></div>
</div>
<div class="cs-anatomy__phone">

![A table with one row under the pointer, in light grey, and one row with a green keyboard outline.](../../assets/images/case-study/cs-dt-clickable-phone.webp)

<div class="cs-frames" aria-hidden="true"><span class="cs-frame is-start" style="left:5.19%;top:33.12%;width:89.62%;height:18.18%"><b>1</b></span><span class="cs-frame is-dot" style="left:4.92%;top:51.04%;width:90.16%;height:13.38%"><b>2</b></span><span class="cs-frame" style="left:81.97%;top:69.09%;width:8.20%;height:7.79%"><b>3</b></span></div>
</div>
</div>
<div class="cs-variant__text">
<h5>Clickable rows</h5>
<ol>
  <li><strong>Pointer:</strong> a light grey layer that keeps the chips visible.</li>
  <li><strong>Keyboard:</strong> a green outline. Enter or Space opens the row.</li>
  <li><strong>Row menu:</strong> works on its own, without opening the row.</li>
</ol>
<p><strong>What it’s used for</strong> Lists where each row opens a record.</p>
<p><strong>Why it’s a variant</strong> Not every table opens something, so rows only react when there’s somewhere to go. At first they worked only with a mouse, so I added the keyboard.</p>
</div>
</section>
<section class="cs-variant">
<div class="cs-anatomy">
<div class="cs-anatomy__wide">

![A table with no rows. It says “Aún no hay proyectos” and has a green “Crear proyecto” button.](../../assets/images/case-study/cs-dt-empty.webp)

<div class="cs-frames" aria-hidden="true"><span class="cs-frame" style="left:30.54%;top:34.50%;width:38.93%;height:24.45%"><b>1</b></span><span class="cs-frame" style="left:38.04%;top:62.45%;width:24.64%;height:18.34%"><b>2</b></span></div>
</div>
<div class="cs-anatomy__phone">

![A table with no rows. It says “Aún no hay proyectos” and has a green “Crear proyecto” button.](../../assets/images/case-study/cs-dt-empty-phone.webp)

<div class="cs-frames" aria-hidden="true"><span class="cs-frame" style="left:20.22%;top:33.03%;width:59.56%;height:26.70%"><b>1</b></span><span class="cs-frame" style="left:31.15%;top:62.44%;width:37.70%;height:20.36%"><b>2</b></span></div>
</div>
</div>
<div class="cs-variant__text">
<h5>Empty</h5>
<ol>
  <li><strong>Message:</strong> says what’s missing and what to do.</li>
  <li><strong>Main action:</strong> one button at most.</li>
</ol>
<p><strong>What it’s used for</strong> A list with nothing in it yet.</p>
<p><strong>Why it’s a variant</strong> The first version showed a single line of text. This one can explain what’s missing and offer the next step.</p>
</div>
</section>
<section class="cs-variant">
<div class="cs-anatomy">
<div class="cs-anatomy__wide">

![A table that didn’t load. It says “No se pudieron cargar los datos” and has an outlined “Reintentar” button.](../../assets/images/case-study/cs-dt-error.webp)

<div class="cs-frames" aria-hidden="true"><span class="cs-frame" style="left:22.86%;top:39.05%;width:54.29%;height:16.42%"><b>1</b></span><span class="cs-frame" style="left:40.54%;top:57.46%;width:18.93%;height:20.90%"><b>2</b></span></div>
</div>
<div class="cs-anatomy__phone">

![A table that didn’t load. It says “No se pudieron cargar los datos” and has an outlined “Reintentar” button.](../../assets/images/case-study/cs-dt-error-phone.webp)

<div class="cs-frames" aria-hidden="true"><span class="cs-frame" style="left:16.67%;top:34.27%;width:66.67%;height:24.88%"><b>1</b></span><span class="cs-frame" style="left:34.97%;top:60.80%;width:30.05%;height:21.13%"><b>2</b></span></div>
</div>
</div>
<div class="cs-variant__text">
<h5>Error</h5>
<ol>
  <li><strong>Message:</strong> screen readers announce it straight away.</li>
  <li><strong>Retry:</strong> outlined, because it’s a secondary action.</li>
</ol>
<p><strong>What it’s used for</strong> Data that didn’t load.</p>
<p><strong>Why it’s a variant</strong> The first version only said that something went wrong. Now people can try again without leaving the table.</p>
</div>
</section>

#### How it changed

<dl class="cs-overview cs-overview--wide">
  <div>
    <dt>Page buttons</dt>
    <dd>The other pages had green outlines, so the current one was harder to spot. Now they’re grey.</dd>
  </div>
  <div>
    <dt>On a phone</dt>
    <dd>A wide table made the whole page scroll sideways. Now only the table scrolls.</dd>
  </div>
  <div>
    <dt>Row height</dt>
    <dd>I considered 29 px for the small size, but it’s too tight for text with chips. It’s 37 px, and the default is 41 px.</dd>
  </div>
</dl>

#### What I rejected

<dl class="cs-overview cs-overview--wide">
  <div>
    <dt>A footer built from scratch</dt>
    <dd>It would have repeated MUI’s page counting for no benefit. I replaced only the buttons.</dd>
  </div>
  <div>
    <dt>A table for each product</dt>
    <dd>The library has one general table, and a guide with examples to copy.</dd>
  </div>
</dl>

#### Where it’s used

Lists, rules, lookup tables and an audit log. Most of them are plain tables.

### Form

A form shows how the pieces work together. This one is an example, built only with the library’s components.

#### What it’s made of

<div class="cs-anatomy">
<div class="cs-anatomy__wide">

![An example “Nuevo proyecto” form in dark mode: name, an email with an error, status, team, description, visibility, notices, and two buttons.](../../assets/images/case-study/cs-form-parts.webp)

<div class="cs-frames is-light" aria-hidden="true"><span class="cs-frame" style="left:7.21%;top:16.72%;width:41.95%;height:13.13%"><b>1</b></span><span class="cs-frame" style="left:50.84%;top:16.72%;width:41.95%;height:15.52%"><b>2</b></span><span class="cs-frame" style="left:7.21%;top:34.33%;width:41.95%;height:10.15%"><b>3</b></span><span class="cs-frame" style="left:7.21%;top:46.57%;width:85.58%;height:19.10%"><b>4</b></span><span class="cs-frame" style="left:7.21%;top:67.76%;width:22.84%;height:14.33%"><b>5</b></span><span class="cs-frame" style="left:50.72%;top:70.90%;width:24.52%;height:4.78%"><b>6</b></span><span class="cs-frame" style="left:50.72%;top:76.27%;width:24.16%;height:4.78%"><b>7</b></span><span class="cs-frame" style="left:69.95%;top:84.18%;width:22.84%;height:6.87%"><b>8</b></span></div>
</div>
<div class="cs-anatomy__phone">

![An example “Nuevo proyecto” form in dark mode: name, an email with an error, status, team, description, visibility, notices, and two buttons.](../../assets/images/case-study/cs-form-parts-phone.webp)

<div class="cs-frames is-light" aria-hidden="true"><span class="cs-frame" style="left:7.18%;top:8.89%;width:85.64%;height:9.78%"><b>1</b></span><span class="cs-frame" style="left:7.18%;top:20.22%;width:85.64%;height:11.56%"><b>2</b></span><span class="cs-frame" style="left:7.18%;top:33.33%;width:85.64%;height:7.56%"><b>3</b></span><span class="cs-frame" style="left:7.18%;top:51.56%;width:85.64%;height:14.22%"><b>4</b></span><span class="cs-frame" style="left:7.18%;top:67.33%;width:48.72%;height:10.67%"><b>5</b></span><span class="cs-frame" style="left:6.92%;top:81.89%;width:52.31%;height:3.56%"><b>6</b></span><span class="cs-frame" style="left:6.92%;top:85.89%;width:51.54%;height:3.56%"><b>7</b></span><span class="cs-frame" style="left:44.10%;top:91.78%;width:48.72%;height:5.11%"><b>8</b></span></div>
</div>
<ol>
  <li><strong>Text field</strong> With an icon and help text.</li>
  <li><strong>Error</strong> The same field when something’s wrong.</li>
  <li><strong>Select</strong> One option from a short list.</li>
  <li><strong>Long text</strong> The same field, with more rows.</li>
  <li><strong>Radio</strong> One choice, with every option visible.</li>
  <li><strong>Checkbox</strong> A yes or no.</li>
  <li><strong>Switch</strong> Turns something on or off.</li>
  <li><strong>Buttons</strong> Only the main action is green.</li>
</ol>
</div>

#### What I looked at

<dl class="cs-overview cs-overview--wide">
  <div>
    <dt>Material</dt>
    <dd><strong>Kept</strong> one outline colour for fields and buttons. <strong>Left</strong> the label that floats into the border. Ours stays above the field.</dd>
  </div>
  <div>
    <dt>Atlassian and Primer</dt>
    <dd><strong>Kept</strong> the idea of naming border colours by their job. That’s where <code>border.control</code> comes from.</dd>
  </div>
  <div>
    <dt>Primer and Polaris</dt>
    <dd><strong>Kept</strong> 14 px text on desktop and 16 px on touch screens, because iPhones zoom in on smaller text.</dd>
  </div>
</dl>

#### The fields

<section class="cs-variant">
<div class="cs-anatomy">
<div class="cs-anatomy__wide">

![A text field with a label, a folder icon, a value and help text.](../../assets/images/case-study/cs-form-text.webp)

<div class="cs-frames" aria-hidden="true"><span class="cs-frame" style="left:4.26%;top:9.26%;width:43.88%;height:20.37%"><b>1</b></span><span class="cs-frame" style="left:7.98%;top:38.89%;width:6.38%;height:22.22%"><b>2</b></span><span class="cs-frame" style="left:4.26%;top:68.52%;width:46.54%;height:20.37%"><b>3</b></span></div>
</div>
<div class="cs-anatomy__phone">

![A text field with a label, a folder icon, a value and help text.](../../assets/images/case-study/cs-form-text.webp)

<div class="cs-frames" aria-hidden="true"><span class="cs-frame" style="left:4.26%;top:9.26%;width:43.88%;height:20.37%"><b>1</b></span><span class="cs-frame" style="left:7.98%;top:38.89%;width:6.38%;height:22.22%"><b>2</b></span><span class="cs-frame" style="left:4.26%;top:68.52%;width:46.54%;height:20.37%"><b>3</b></span></div>
</div>
</div>
<div class="cs-variant__text">
<h5>Text field</h5>
<ol>
  <li><strong>Label:</strong> always visible, above the field.</li>
  <li><strong>Icon:</strong> optional.</li>
  <li><strong>Help text:</strong> a hint, or the format to use.</li>
</ol>
<p><strong>What it’s used for</strong> A name, a code, an email or a note.</p>
<p><strong>Why it’s separate</strong> It’s the base. The other fields share its label, border and help text.</p>
</div>
</section>
<section class="cs-variant">
<div class="cs-anatomy">
<div class="cs-anatomy__wide">

![A select with the label “Estado” and the value “En curso”.](../../assets/images/case-study/cs-form-select.webp)

<div class="cs-frames" aria-hidden="true"><span class="cs-frame" style="left:7.45%;top:47.73%;width:22.87%;height:28.41%"><b>1</b></span><span class="cs-frame" style="left:86.70%;top:45.45%;width:7.45%;height:31.82%"><b>2</b></span></div>
</div>
<div class="cs-anatomy__phone">

![A select with the label “Estado” and the value “En curso”.](../../assets/images/case-study/cs-form-select.webp)

<div class="cs-frames" aria-hidden="true"><span class="cs-frame" style="left:7.45%;top:47.73%;width:22.87%;height:28.41%"><b>1</b></span><span class="cs-frame" style="left:86.70%;top:45.45%;width:7.45%;height:31.82%"><b>2</b></span></div>
</div>
</div>
<div class="cs-variant__text">
<h5>Select</h5>
<ol>
  <li><strong>Value:</strong> one of the options in the list.</li>
  <li><strong>Arrow:</strong> shows that a list will open.</li>
</ol>
<p><strong>What it’s used for</strong> Three to about ten options that people already know, such as a status.</p>
<p><strong>Why it’s separate</strong> Typing isn’t needed when the options are few. Longer lists use Autocomplete, which lets people search.</p>
</div>
</section>
<section class="cs-variant">
<div class="cs-anatomy">
<div class="cs-anatomy__wide">

![Two radio buttons, a ticked checkbox and a switch turned on.](../../assets/images/case-study/cs-form-choices.webp)

<div class="cs-frames" aria-hidden="true"><span class="cs-frame" style="left:2.50%;top:13.18%;width:70.54%;height:30.91%"><b>1</b></span><span class="cs-frame" style="left:2.50%;top:64.09%;width:72.86%;height:13.64%"><b>2</b></span><span class="cs-frame" style="left:2.50%;top:80.45%;width:71.79%;height:13.64%"><b>3</b></span></div>
</div>
<div class="cs-anatomy__phone">

![Two radio buttons, a ticked checkbox and a switch turned on.](../../assets/images/case-study/cs-form-choices.webp)

<div class="cs-frames" aria-hidden="true"><span class="cs-frame" style="left:2.50%;top:13.18%;width:70.54%;height:30.91%"><b>1</b></span><span class="cs-frame" style="left:2.50%;top:64.09%;width:72.86%;height:13.64%"><b>2</b></span><span class="cs-frame" style="left:2.50%;top:80.45%;width:71.79%;height:13.64%"><b>3</b></span></div>
</div>
</div>
<div class="cs-variant__text">
<h5>Radio, checkbox and switch</h5>
<ol>
  <li><strong>Radio:</strong> two to five options, and people pick one.</li>
  <li><strong>Checkbox:</strong> a yes or no, or several at once.</li>
  <li><strong>Switch:</strong> turns something on or off.</li>
</ol>
<p><strong>What it’s used for</strong> Short choices that are worth seeing without opening a list.</p>
<p><strong>Why it’s separate</strong> A list would hide the options. Here they’re all visible.</p>
</div>
</section>
<section class="cs-variant">
<div class="cs-anatomy">
<div class="cs-anatomy__wide">

![An email field in red, with the message “Escribe un correo completo, como nombre@ejemplo.com”.](../../assets/images/case-study/cs-form-error.webp)

<div class="cs-frames" aria-hidden="true"><span class="cs-frame" style="left:4.26%;top:8.06%;width:39.89%;height:17.74%"><b>1</b></span><span class="cs-frame" style="left:4.26%;top:25.81%;width:92.29%;height:35.48%"><b>2</b></span><span class="cs-frame" style="left:4.26%;top:60.48%;width:61.17%;height:29.84%"><b>3</b></span></div>
</div>
<div class="cs-anatomy__phone">

![An email field in red, with the message “Escribe un correo completo, como nombre@ejemplo.com”.](../../assets/images/case-study/cs-form-error.webp)

<div class="cs-frames" aria-hidden="true"><span class="cs-frame" style="left:4.26%;top:8.06%;width:39.89%;height:17.74%"><b>1</b></span><span class="cs-frame" style="left:4.26%;top:25.81%;width:92.29%;height:35.48%"><b>2</b></span><span class="cs-frame" style="left:4.26%;top:60.48%;width:61.17%;height:29.84%"><b>3</b></span></div>
</div>
</div>
<div class="cs-variant__text">
<h5>Error</h5>
<ol>
  <li><strong>Label:</strong> turns red too.</li>
  <li><strong>Border:</strong> red, at the same width, so nothing moves.</li>
  <li><strong>Message:</strong> replaces the help text, and gives an example.</li>
</ol>
<p><strong>What it’s used for</strong> An answer that’s missing or in the wrong format.</p>
<p><strong>Why it looks like this</strong> Colour alone isn’t enough. “Invalid field” isn’t either, so the message says how to fix it.</p>
</div>
</section>

#### How it changed

<dl class="cs-overview cs-overview--wide">
  <div>
    <dt>Border</dt>
    <dd>This is how I got to <code>border.control</code>. I tried a white fill first, but on the grey page each field looked like a white box. So I removed the fill and made the border darker.</dd>
  </div>
  <div>
    <dt>Height</dt>
    <dd>Fields were about 39 px and buttons 36 px, so they didn’t line up. Now both are 36 px.</dd>
  </div>
</dl>

![Two field designs compared on a white card and on the grey page: a white-filled field that reads as a white box on grey, and the chosen field with no fill and a darker border.](../../assets/images/case-study/cs-visual-field-fill.webp)
![Two fields on the grey page: the rejected one filled with white, above the chosen one with no fill and a darker border.](../../assets/images/case-study/cs-visual-field-fill-phone.webp)
*Top: the one I tried. Bottom: the one I chose.*

#### What I rejected

<dl class="cs-overview cs-overview--wide">
  <div>
    <dt>Ready-made fields</dt>
    <dd>One component with the checkbox, label and error already joined. Every field already in the product would have needed rewriting, so we kept small parts that teams combine.</dd>
  </div>
</dl>

#### Where it’s used

In the windows where people create and edit things, and in the filters above lists.

## Documentation

Every finished component has a page in Figma and one in Storybook, linked to each other. This is the Figma page for Tooltip.

<div class="cs-anatomy cs-anatomy--all">
<div class="cs-anatomy__shot">

![The Tooltip page in Figma, with its status, a table of properties, every state in light and dark, usage examples and the tokens it uses.](../../assets/images/case-study/cs-figma-component-page.webp)

<div class="cs-frames" aria-hidden="true"><span class="cs-frame is-in" style="left:1.83%;top:2.51%;width:26.96%;height:20.62%"><b>1</b></span><span class="cs-frame is-in" style="left:55.16%;top:2.51%;width:43.01%;height:21.75%"><b>2</b></span><span class="cs-frame is-in" style="left:1.83%;top:29.16%;width:81.95%;height:25.85%"><b>3</b></span><span class="cs-frame is-in" style="left:1.83%;top:57.29%;width:39.02%;height:42.60%"><b>4</b></span><span class="cs-frame is-in" style="left:42.51%;top:57.29%;width:38.69%;height:23.46%"><b>5</b></span></div>
</div>
<ol>
  <li><strong>Status and purpose</strong> Is it ready, and what is it for?</li>
  <li><strong>Properties</strong> Each option, next to its name in code.</li>
  <li><strong>States</strong> All of them, in light and dark.</li>
  <li><strong>Usage</strong> When to use it, with examples.</li>
  <li><strong>Tokens</strong> Which ones it uses, and where.</li>
</ol>
</div>

### When to use it, and when not to

The usage part says what to use instead. Here, instructions go under the field instead of in a tooltip.

![The usage part of the Tooltip page. Do: name every icon button with two to four words that start with a verb. Don’t: put instructions for a field in a tooltip.](../../assets/images/case-study/cs-docs-usage.webp)
![The usage part of the Tooltip page. Do: name every icon button with two to four words that start with a verb. Don’t: put instructions for a field in a tooltip.](../../assets/images/case-study/cs-docs-usage-phone.webp)
*The usage part of the same page, closer up.*

Tables have a guide of their own. Its advice is to pick the smallest option that does the job:

<dl class="cs-overview cs-overview--wide">
  <div>
    <dt>A few fixed rows</dt>
    <dd>Use the table’s rows and cells on their own.</dd>
  </div>
  <div>
    <dt>Data that loads</dt>
    <dd>Use Data table.</dd>
  </div>
  <div>
    <dt>Data with chips, dates or actions</dt>
    <dd>Use Data table, and start from the example in the guide.</dd>
  </div>
  <div>
    <dt>Not a table</dt>
    <dd>Use List for a single column, and Grid or Stack for page layout.</dd>
  </div>
</dl>

### How decisions get made

<dl class="cs-overview cs-overview--wide">
  <div>
    <dt>Before</dt>
    <dd>Open questions waited for one big team review. More than half of the components were stuck.</dd>
  </div>
  <div>
    <dt>Now</dt>
    <dd>I decide each one when I work on that component, starting from how MUI and other design systems handle it, and write the reason on the team’s board.</dd>
  </div>
  <div>
    <dt>Ready means ready</dt>
    <dd>A component has to pass 14 checks across design, code and documentation. At the start none did. Now most do.</dd>
  </div>
  <div>
    <dt>Engineers shape it too</dt>
    <dd>They added the plain table and the highlighted rows. When one of them needed folding groups in a menu, that need became part of the new navigation.</dd>
  </div>
  <div>
    <dt>Still open</dt>
    <dd>How teams ask for a new component. For now they open a ticket, while we agree on the full process.</dd>
  </div>
</dl>

## Design, code and AI

### Keeping design and code in sync

Each side leads on what it does best. Token values start in Figma, and component changes start in code.

#### Tokens: from Figma to code

<div class="cs-diagram" role="group" aria-label="How a token gets from Figma to a component">
  <ol>
    <li><strong>Figma variables</strong><span>Primitive and semantic, light and dark</span></li>
    <li><strong>Token files</strong><span>The same groups and names as Figma</span></li>
    <li><strong>Build</strong><span>Style Dictionary makes the light and dark versions</span></li>
    <li><strong>Package</strong><span>Typed JavaScript and CSS variables</span></li>
    <li><strong>Theme</strong><span>MUI reads the tokens</span></li>
    <li><strong>Components</strong><span>They update with the theme</span></li>
  </ol>
</div>

#### Components: from code to Figma

A new component is proposed in Figma first. After that, every change is built and reviewed in code. Then I update the Figma component to match and publish the library, so designers work with what’s really there.

#### What catches the differences

<dl class="cs-overview cs-overview--wide">
  <div>
    <dt>A script</dt>
    <dd>It compares the Figma variables with the token files and lists every difference.</dd>
  </div>
  <div>
    <dt>One description</dt>
    <dd>Token descriptions are written in Figma, and the script copies them to the code.</dd>
  </div>
  <div>
    <dt>The same options</dt>
    <dd>When menus got a compact size in code, they got the same option in Figma. I also removed a status dot from the Figma avatar, because it didn’t exist in code.</dd>
  </div>
</dl>

### How I work with AI

I used Claude Code to write code and documentation, and connected it to Figma so it could edit the library too. I treat its work like anyone else’s: it gets a brief and a review.

<div class="cs-diagram" role="group" aria-label="One component, from brief to record">
  <ol>
    <li><strong>Brief</strong><span>What exists, the goal and the options. I approve it.</span></li>
    <li><strong>Compare</strong><span>Today next to the proposal, measured</span></li>
    <li><strong>Build</strong><span>Tests first, then the code and its documentation</span></li>
    <li><strong>Review</strong><span>A second AI checks it, then I do</span></li>
    <li><strong>Figma</strong><span>AI updates the component. I publish it.</span></li>
    <li><strong>Record</strong><span>What changed and why, for the next session</span></li>
  </ol>
</div>

This is that comparison for Button. Three sizes were only 3.5 px apart, so I proposed steps of 8.

<div data-button-heights></div>

![Small, medium and large buttons, today and proposed. Today’s heights are uneven, from 38.8 to 44.3 pixels. The proposed ones are 28, 36 and 44.](../../assets/images/case-study/cs-comparison-button-sizes.webp)
![Small, medium and large buttons, today and proposed. Today’s heights are uneven, from 38.8 to 44.3 pixels. The proposed ones are 28, 36 and 44.](../../assets/images/case-study/cs-comparison-button-sizes-phone.webp)
*The comparison step for Button, today (“Hoy”) and proposed (“Propuesta”). It’s how I decide before anything gets built.*

#### Rules that came from mistakes

<dl class="cs-overview cs-overview--wide">
  <div>
    <dt>It deleted my work</dt>
    <dd>AI cleaned up a Figma page it thought was empty and deleted a piece of documentation. I restored it. Now it can only delete what it made in that session.</dd>
  </div>
  <div>
    <dt>It missed problems</dt>
    <dd>Its checks passed a page where I found content that didn’t fit and a line that was too faint. Now every page is checked in the browser before I review it.</dd>
  </div>
  <div>
    <dt>It leaked code</dt>
    <dd>Internal code showed up in the examples developers copy. Now every example is opened and read in the review.</dd>
  </div>
</dl>

AI made the work faster. Deciding what to build, and what was good enough, stayed with me.

## Adoption

We used the library to build the complete demo for a new project: about 20 screens, in two weeks.

Engineers were surprised by how well the components fit together. They share the same tokens, and fields and buttons are the same height, so they line up side by side.

The library is also in use in a first product. Here’s each component, and where it goes on a screen. The screen is an example, because the real ones are private.

<section class="cs-use">
<div class="cs-use__part">
<h3>Navigation</h3>

![A rail of section icons with a panel of pages beside it.](../../assets/images/case-study/map/whole-navigation.webp)

<p class="cs-use__what">The main menu of the first product. It replaced the library’s first sidebar, which didn’t adapt to narrow windows.</p>
</div>
<div class="cs-use__screen">

![Navigation, highlighted on the left of the example page.](../../assets/images/case-study/cs-adoption-example.webp)

<span aria-hidden="true" style="left:0.00%;top:0.00%;width:22.22%;height:100.00%"></span>
</div>
</section>
<section class="cs-use">
<div class="cs-use__part">
<h3>Filter bar</h3>

![A search field and two selects in a row.](../../assets/images/case-study/cs-adoption-filter-bar.webp)

<p class="cs-use__what">Search and filters above a list. It replaces the ones made by hand on each screen.</p>
</div>
<div class="cs-use__screen">

![Filter bar, highlighted above the table on the example page.](../../assets/images/case-study/cs-adoption-example.webp)

<span aria-hidden="true" style="left:23.47%;top:10.16%;width:75.28%;height:19.35%"></span>
</div>
</section>
<section class="cs-use">
<div class="cs-use__part">
<h3>Data table</h3>

![A table with a red row marked “Retrasado” and an orange row marked “En pausa”.](../../assets/images/case-study/cs-dt-tones-phone.webp)

<p class="cs-use__what">Any list of records. Loading, empty and error messages come built in, so teams don’t have to make their own.</p>
</div>
<div class="cs-use__screen">

![Data table, highlighted in the middle of the example page.](../../assets/images/case-study/cs-adoption-example.webp)

<span aria-hidden="true" style="left:23.68%;top:30.97%;width:74.86%;height:67.42%"></span>
</div>
</section>
<section class="cs-use">
<div class="cs-use__part">
<h3>Chip</h3>

![Four status chips: active, draft, paused and late.](../../assets/images/case-study/cs-adoption-chip.webp)

<p class="cs-use__what">The status of each item, in tables and elsewhere.</p>
</div>
<div class="cs-use__screen">

![Chips, highlighted in the status column of the example page.](../../assets/images/case-study/cs-adoption-example.webp)

<span aria-hidden="true" style="left:46.39%;top:38.39%;width:6.25%;height:51.94%"></span>
</div>
</section>

## What I learned

The colours were rarely the problem. Their names were: one name with two meanings, or a hover colour used where nothing was being hovered.

A system also isn’t finished when its components are. Teams need to know which one to use, whether it’s ready, and how to ask for what’s missing. That last part is what I’d work on next.
