# PromptForge Accessibility Audit Checklist

## ✅ Accessibility Standards Compliance

### WCAG 2.1 Level AA Compliance

#### Perceivable
- [ ] **Text Alternatives**: All images have appropriate alt text
- [ ] **Color Contrast**: All text meets minimum contrast ratios (4.5:1 normal, 3:1 large text)
- [ ] **Resize Text**: Content is readable and functional when zoomed to 200%
- [ ] **Images of Text**: Avoided where possible, alternatives provided
- [ ] **Reflow**: Content reflows without horizontal scrolling at 320px width
- [ ] **Non-text Contrast**: UI components meet 3:1 contrast ratio
- [ ] **Text Spacing**: Text remains readable with increased spacing
- [ ] **Content on Hover**: Additional content dismissible, hoverable, persistent

#### Operable
- [ ] **Keyboard Navigation**: All interactive elements accessible via keyboard
- [ ] **No Keyboard Trap**: Focus never trapped without escape method
- [ ] **Timing Adjustable**: Users can extend time limits or they're disabled
- [ ] **Pause, Stop, Hide**: Auto-updating content can be controlled
- [ ] **Three Flashes**: No content flashes more than 3 times per second
- [ ] **Skip Links**: Provided to bypass repeated content
- [ ] **Page Titles**: Descriptive and unique page titles
- [ ] **Focus Order**: Logical tab order maintained
- [ ] **Link Purpose**: Link text describes destination or function
- [ ] **Multiple Ways**: More than one way to locate pages
- [ ] **Headings and Labels**: Descriptive headings and labels provided
- [ ] **Focus Visible**: Keyboard focus indicator always visible
- [ ] **Character Key Shortcuts**: Can be turned off or remapped if single character

#### Understandable
- [ ] **Language**: Page language identified programmatically
- [ ] **Language of Parts**: Language changes identified
- [ ] **On Focus**: Focus doesn't trigger unexpected context changes
- [ ] **On Input**: Input doesn't trigger unexpected context changes
- [ ] **Consistent Navigation**: Navigation consistent across pages
- [ ] **Consistent Identification**: Same functionality identified consistently
- [ ] **Error Identification**: Errors clearly identified and described
- [ ] **Labels or Instructions**: Provided for user input
- [ ] **Error Suggestions**: Suggestions provided for invalid input
- [ ] **Error Prevention**: Important data verified before submission

#### Robust
- [ ] **Parsing**: HTML validates and has complete start/end tags
- [ ] **Name, Role, Value**: All UI components have accessible name and role
- [ ] **Status Messages**: Programmatically determinable status messages

## 🔧 Technical Implementation

### Semantic HTML
- [ ] Proper heading hierarchy (h1 → h6)
- [ ] Semantic landmarks (main, nav, aside, footer)
- [ ] Form labels properly associated with inputs
- [ ] Button elements for interactive actions
- [ ] List markup for grouped items

### ARIA Implementation
- [ ] ARIA labels for complex components
- [ ] ARIA descriptions where helpful
- [ ] ARIA states (expanded, selected, checked)
- [ ] ARIA properties (required, invalid, describedby)
- [ ] Live regions for dynamic content
- [ ] ARIA landmarks where HTML5 semantics insufficient

### Focus Management
- [ ] Logical tab order
- [ ] Focus trapping in modals
- [ ] Focus restoration after modal close
- [ ] Skip links implementation
- [ ] Focus indicators visible and distinct

## 🎨 Design & UX

### Color & Contrast
- [ ] Information not conveyed by color alone
- [ ] Error states don't rely solely on color
- [ ] Focus indicators have sufficient contrast
- [ ] Interactive elements distinguishable from static content

### Typography
- [ ] Font sizes appropriate for readability
- [ ] Line height sufficient for readability
- [ ] Text doesn't overflow containers when enlarged
- [ ] Font choices support dyslexic users

### Layout & Spacing
- [ ] Minimum 44px touch target size on mobile
- [ ] Sufficient spacing between interactive elements
- [ ] Content readable without horizontal scrolling
- [ ] Responsive design accommodates different viewport sizes

## 🧪 Testing Requirements

### Automated Testing
- [ ] axe-core accessibility testing integrated
- [ ] Lighthouse accessibility audits passing
- [ ] Pa11y or similar CLI testing
- [ ] Color contrast testing tools

### Manual Testing
- [ ] Keyboard-only navigation testing
- [ ] Screen reader testing (NVDA, JAWS, VoiceOver)
- [ ] Voice control testing (Dragon NaturallySpeaking)
- [ ] High contrast mode testing
- [ ] Zoom testing up to 200%
- [ ] Mobile accessibility testing

### User Testing
- [ ] Testing with users with disabilities
- [ ] Feedback collection from accessibility community
- [ ] Usability testing with assistive technology users

## 📱 Mobile Accessibility

- [ ] Touch targets minimum 44x44px
- [ ] Swipe gestures have alternatives
- [ ] Screen orientation changes handled gracefully
- [ ] Content remains accessible when zoomed
- [ ] Voice input supported where appropriate

## 🚨 Common Issues to Avoid

- [ ] Images without alt text
- [ ] Form inputs without labels
- [ ] Insufficient color contrast
- [ ] Keyboard traps in modals
- [ ] Missing skip links
- [ ] Auto-playing media without controls
- [ ] Flickering or flashing content
- [ ] Time limits without extensions
- [ ] Context changes without warning
- [ ] Error messages not associated with inputs

## 📋 Review Process

### Pre-Launch Checklist
- [ ] Automated accessibility tests passing
- [ ] Manual keyboard testing completed
- [ ] Screen reader testing completed
- [ ] Color contrast verified
- [ ] Documentation updated with accessibility features
- [ ] Team trained on accessibility best practices

### Post-Launch Monitoring
- [ ] Regular accessibility audits scheduled
- [ ] User feedback collection system in place
- [ ] Accessibility testing in CI/CD pipeline
- [ ] Performance monitoring for assistive technology
- [ ] Regular updates to accessibility documentation

## 🔗 Resources

- [WCAG 2.1 Guidelines](https://www.w3.org/WAI/WCAG21/quickref/)
- [axe DevTools](https://www.deque.com/axe/devtools/)
- [WebAIM Screen Reader Testing](https://webaim.org/articles/screenreader_testing/)
- [Color Contrast Analyzers](https://www.tpgi.com/color-contrast-checker/)
- [Accessibility Developer Guide](https://www.accessibility-developer-guide.com/)

## 📝 Notes

- This checklist should be reviewed and updated regularly
- All team members should be familiar with basic accessibility principles
- Consider accessibility early in the design and development process
- Regular user testing with people with disabilities is invaluable
- Accessibility is an ongoing process, not a one-time checklist