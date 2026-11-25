# Software Requirements Specification for ClinicBook

---

## Table of Contents

- [Table of Contents](#table-of-contents)
- [Revision History](#revision-history)
- [1. Introduction](#1-introduction)
  - [1.1 Purpose](#11-purpose)
  - [1.2 Document Conventions](#12-document-conventions)
  - [1.3 Intended Audience and Reading Suggestions](#13-intended-audience-and-reading-suggestions)
  - [1.4 Product Scope](#14-product-scope)
  - [1.5 References](#15-references)
- [2. Overall Description](#2-overall-description)
  - [2.1 Product Perspective](#21-product-perspective)
  - [2.2 Product Functions](#22-product-functions)
  - [2.3 User Classes and Characteristics](#23-user-classes-and-characteristics)
  - [2.4 Operating Environment](#24-operating-environment)
  - [2.5 Design and Implementation Constraints](#25-design-and-implementation-constraints)
  - [2.6 User Documentation](#26-user-documentation)
  - [2.7 Assumptions and Dependencies](#27-assumptions-and-dependencies)
- [3. External Interface Requirements](#3-external-interface-requirements)
  - [3.1 User Interfaces](#31-user-interfaces)
  - [3.2 Hardware Interfaces](#32-hardware-interfaces)
  - [3.3 Software Interfaces](#33-software-interfaces)
  - [3.4 Communications Interfaces](#34-communications-interfaces)
- [4. System Features](#4-system-features)
  - [4.1 System Feature 1: Appointment Booking, Rescheduling and Canceling](#41-system-feature-1-appointment-booking-rescheduling-and-canceling)
    - [4.1.1 Description and Priority](#411-description-and-priority)
    - [4.1.2 Stimulus/Response Sequences](#412-stimulusresponse-sequences)
    - [4.1.3 Functional Requirements](#413-functional-requirements)
  - [4.2 System Feature 2: Appointment Reminders](#42-system-feature-2-appointment-reminders)
    - [4.2.1 Description and Priority](#421-description-and-priority)
    - [4.2.2 Stimulus/Response Sequences](#422-stimulusresponse-sequences)
    - [4.2.3 Functional Requirements](#423-functional-requirements)
  - [4.3 System Feature 3: Role-Based Data Visibility](#43-system-feature-3-role-based-data-visibility)
    - [4.3.1 Description and Priority](#431-description-and-priority)
    - [4.3.2 Stimulus/Response Sequences](#432-stimulusresponse-sequences)
    - [4.3.3 Functional Requirements](#433-functional-requirements)
  - [4.4 System Feature 4: No-Show and Late-Cancellation Handling](#44-system-feature-4-no-show-and-late-cancellation-handling)
    - [4.4.1 Description and Priority](#441-description-and-priority)
    - [4.4.2 Stimulus/Response Sequences](#442-stimulusresponse-sequences)
    - [4.4.3 Functional Requirements](#443-functional-requirements)
  - [4.5 System Feature 5: MediDesk Synchronization](#45-system-feature-5-medidesk-synchronization)
    - [4.5.1 Description and Priority](#451-description-and-priority)
    - [4.5.2 Stimulus/Response Sequences](#452-stimulusresponse-sequences)
    - [4.5.3 Functional Requirements](#453-functional-requirements)
- [5. Other Nonfunctional Requirements](#5-other-nonfunctional-requirements)
  - [5.1 Performance Requirements](#51-performance-requirements)
  - [5.2 Safety Requirements](#52-safety-requirements)
  - [5.3 Security Requirements](#53-security-requirements)
  - [5.4 Software Quality Attributes](#54-software-quality-attributes)
  - [5.5 Business Rules](#55-business-rules)
- [6. Other Requirements](#6-other-requirements)
- [Appendix A: Glossary](#appendix-a-glossary)
- [Appendix B: Analysis Models](#appendix-b-analysis-models)
- [Appendix C: To Be Determined List](#appendix-c-to-be-determined-list)

---

## Revision History

| Name | Date | Reason For Changes | Version |
| :--- | :--- | :--- | :--- |
| | | | |

---

## 1. Introduction

### 1.1 Purpose
<!-- Document target product, version/release scope, and whether this covers a full system or subsystem. -->

### 1.2 Document Conventions
<!-- Document formatting rules, highlighting conventions, and requirement priority inheritance rules. -->

### 1.3 Intended Audience and Reading Suggestions
<!-- Identify target reader roles, document organization, and recommended reading order by role. -->

### 1.4 Product Scope
<!-- Summarize product overview, benefits, objectives, goals, and alignment with business goals. -->

### 1.5 References
<!-- List referenced documents, standards, specs, or URLs with full identifying details. -->

---

## 2. Overall Description

### 2.1 Product Perspective
<!-- Describe product origin/context, relationship to existing systems or larger systems, and key interfaces. -->

### 2.2 Product Functions
<!-- Provide a high-level summary of major product functions and how functional groups relate. -->

### 2.3 User Classes and Characteristics
<!-- Identify anticipated user groups, their traits/privileges/expertise, and relative importance. -->

### 2.4 Operating Environment
<!-- Specify target hardware, operating system versions, and coexisting software components. -->

### 2.5 Design and Implementation Constraints
<!-- Record policies, hardware limits, tech/database choices, protocols, security, and coding standards. -->

### 2.6 User Documentation
<!-- List accompanying user-facing documentation deliverables and expected formats or standards. -->

### 2.7 Assumptions and Dependencies
<!-- Capture assumed conditions and external project/component dependencies. -->

---

## 3. External Interface Requirements

### 3.1 User Interfaces
<!-- Define logical UI traits, style guides, layout rules, standard controls/shortcuts, and error display rules. -->

### 3.2 Hardware Interfaces
<!-- Define logical/physical hardware interfaces, supported devices, data/control flows, and protocols. -->

### 3.3 Software Interfaces
<!-- Define connections to external software/databases/libraries, data exchanges, and sharing rules. -->

### 3.4 Communications Interfaces
<!-- Define communication channels, protocols, message formats, security/encryption, and sync/rate rules. -->

---

## 4. System Features
<!-- Organize functional requirements by feature, use case, mode, user/object class, or hierarchy. -->

### 4.1 System Feature 1: Appointment Booking, Rescheduling and Canceling

#### 4.1.1 Description and Priority
<!-- Provide a brief feature summary and priority level/ratings (High/Medium/Low; optional benefit, penalty, cost, risk ratings on a 1–9 scale). --> 
Patients, meaning enrolled students and university employees, use ClinicBook to find a free slot and to book, reschedule, or cancel their own appointments so they no longer have to phone the reception team. This feature is the main way the project meets BG01 and BG03.
Priority level: High (benefit 9, penalty 9, cost 6, risk 5).

The following rules apply to this feature. There are three appointment types: general consultation with physician (within 15 minutes), a nurse appointment(15 minutes), and a counseling session with the psychologist (50 minutes). The UHC is open Monday to Friday from 8:00 A.M to 4:00 P.M, so, the last 15-minute slot starts at 3:45 P.M and the last counseling slot starts at 3:10 P.M. A slot can be booked from 1 hour before it starts up to 14 days ahead, or up to 28 days ahead for counseling. A patient can hold at most 2 future appointments, and only 1 of them can be a counseling session. Appointments can be rescheduled or canceled online up until their start time. Whether a cancelation counts as late, and what happens after that is defined in F4.

ClinicBook supports English and German across the whole system. The patient picks a language in their profile and every feature, including the reminders in F2, uses that choice. For planing we expect about 15,000 students and 2,500 employees with peaks in Monday mornings in the first 4 weeks of each semester and during flu season (November to February). The measureable targets for these peaks are in section 5.

This feature doesn't cover keeping availability up to-date, with MediDesk(F5), what reception staff and clinicians can see (F3), or the consequences of a late cancelation(F4).

#### 4.1.2 Stimulus/Response Sequences
<!-- List user actions and corresponding system responses for this feature. --> 
1. The patient opens ClinicBook. The system sends them to the university login (R03).
2. The patient chooses "Book appoinment" and selects an appointment type. The system shows the free slot of that type within the allowed booking window.
3. The patient picks a slot and confirms. The system books the appointment and shows a confirmation with the date, time, type, and booking number.
4. The patient opens "My appointments" and chooses "reschedule". The system shows free slots of the same type. Once the patient pciks one, the system moves booking and releases the old slot.
5. The patient chooses "Canceled" either from "My appointments" or from the link in a reminder(R05). The system asks them to confirm, then cancels the appointment and releases the slot.

#### 4.1.3 Functional Requirements
<!-- Itemize detailed, testable functional requirements using unique IDs and TBD where pending. -->

- **R01:** The system shall let a logged-in patient view free slots and book an appointment of type general consultation, nurse appointment, or counseling session. The slot must start at least 1 hour and at most 14 days after the time of booking (28 days for counseling) and fall within opening hours. The booking is only allowed if the patient wouldn't then hold more than 2 future appointments or more than 1 future counseling session.
Classification: FR
Case Trace: In-scope "Booking...Appointments" and "Viewing Available appointment slots" (BG1, BG3).
Prototype Trace: P-Book, P-Slots, P-Confirm.
Test: Booking a counseling session 27 days ahead works. Booking a general consultation 15 days ahead is refused, and so is booking a slot that starts in 30 minutes. A third future appointment is rejected and so is a second future counseling session.

- **R02:** The system shall let a logged-in patient reschedule their own appointment to another free slot of the same type, or cancel it, at any time before its start time. The freed slot shall become available for booking immediately.
Classification: FR.
Case Trace: In-scope "changing, and canceling appointments"; BG1,BG3.
Prototype Trace: P-MyAppointments, P-Reschedule, P-CancelConfirm.
Test: Cancelling 1 minute before the start time works, and the slot shows as free straight away. Cancelling after the start time is refused. Rescheduling a nurse appointment only offers nurse slots.

- **R03:** Patients shall log in to ClinicBook only via their existing university account (single sign-on). ClinicBook shall not create nor store its own patient passwords, and a person without an active university account shall not be able to login. 
Classification: C.
Case Trace: Known Constraint "Patients must log in using their existing university account".
Prototype Trace: P-Login.
Test: Opening ClinicBook redirects to the university's SSO page. A deactivated test account is refused. The database has no password field for patience.
### 4.2 System Feature 2: Appointment Reminders

#### 4.2.1 Description and Priority
<!-- Provide a brief feature summary and priority level/ratings. -->
ClinicBook reminds patients about their upcoming appointments and lets them confirm that they will attend, so fewer booked slots go to waste. This feature is the main way the project meets BG2.

Priority: High (Benefit 8, Penalty 7, Cost 3, Risk 3)

Reminders are sent by email to the patient's univeristy address. Every patient already has one, and email costs nothing per message, which suits the fixed budget. We decided against SMS because each message would cost money.

The first reminder goes out 48 hours before the appointment and the second 3 hours before. If a reminder's send time has already passed when the appointment is booked, that remninder is skipped. The first reminder includes a "Confirm attendance" link and a "Cancel" link, and confirming is optional. Reminders are written in the language the patient chose under F1.

This feature does not cover cancelling itself, even when the patient starts from a reminder (that is F1,R02). It also does not conver the rule that reminders must not contain health information (F3) or what happens when a patient does not attend (F4).

#### 4.2.2 Stimulus/Response Sequences
<!-- List user actions and corresponding system responses for this feature. -->
1. An appointment is 48 hours away. The system sends the first reminder email with the date, time, appointment type, location, and the Confirm and Cancel links.
2. The patient clicks "Confirm attendance". The system marks the appointment as confirmed and shows a confirmation page.
3. The patient clicks "Cancel". The system asks them to log in (R03) and then opens the cancellation step from R02.
4. The appointment is 3 hours away. The system sends the second reminder email, without links.
5. The appointment is rescheduled or cancelled. The system withdraws any reminders still pending for the old time,and after a reschedule it schedules new ones for the new time.

#### 4.2.3 Functional Requirements
<!-- Itemize detailed, testable functional requirements using unique IDs and TBD where pending. -->

- **R04:** The system shall send a reminder email to the patient's university email address 48 hours before each booked appointment, in the patient's chosen language. Any reminder whose send time has already passed when the appointment is booked shall be skipped. When an appointment is cancelled or rescheduled, the system shall withdraw or reschedule its pending reminders.
Classification: FR.
Case trace: In scope "Sending appointment reminders";BG2
Prototype trace: P-ReminderEmail
Test: An appointment booked 5 days ahead get two emails, one at 48 hours and one at 3 hours. An appointment booked 24 hours ahead only gets the 3-hour email. Rescheduling replaces both reminders. A patient with English selected receives the email in English.

- **R05:** The 48-hour reminder shall contain a single-use "Confirm attendance" link and a "Cancel" link. Using the confirm link before the appointment starts shall mark the appointment as confirmed without the patient having to log in. The cancel link shall lead to the cancellation function in R02.
Classification:FR.
Case trace: In Scope "Sending appointment reminders";BG2
Prototype trace: P-ReminderEmail, P-confirmed
Test: Clicking Confirm marks the appointment as confirmed. Clicking the same link a second time does nothing. Clicking it after the start time is refused. Clicking Cancel while logged out shows the login page first and then the R02 cancel screen.

- **R06:** At least 99% of reminder emails in a calendar month shall be handed to the university mail server with 10 minutes of their scheduled send time.
Classification: NFR.
Case trace: BG2 (a reminder that arrives late does not prevent a missed appointment)
Prototype trace: None, since this is back-end behaviour checked through the send log 
Test: Compare scheduled and actual send times in the mail log over one month, or during a load test of 1,000 reminders. The requirement fails if fewer than 99% go out within 10 minutes.

### 4.3 System Feature 3: Role-Based Data Visibility

#### 4.3.1 Description and Priority
**Priority: High**
Role based Data visibility control that regulates the appointment and patient information which the particular user group (patient, receptionist, general physician, nurse, and psychologist) can access or change within the application, encrypts all the stored and communicated booking information, and removes any identifiable or health care information from outgoing reminders.

#### 4.3.2 Stimulus/Response Sequences
**Stimulus 1:** The authenticated user requests to view the booking details for which he/she is authorized to view per BR-01 (Section 5.5).

**Response:** The system fetches the encrypted booking and displays data only from those data fields which are accessible to the user’s role.

**Stimulus 2:** The authenticated user tries to view the data field or perform any action (booking, rescheduling, cancellation, or arrival marking), which is not allowed for the user’s role according to BR-01 or BR-02 (Section 5.5).

**Response:** The system prevents the operation and displays an access denied message to the user.

**Stimulus 3:** Triggering of feature F2 results in the generation of an outbound appointment reminder for an existing booking.

**Response:** The system removes the identity information of the patient, patient contacts, appointment type, assigned clinician, and no-show history from the message and sends only neutral booking fields specified by F2 *(to be replaced by actual fields when F2 is done)*.

#### 4.3.3 Functional Requirements

- **R07 \[FR]:** The system must restrict access to the views and actions associated with a given role in the Data Visibility Matrix (BR-01, 5.5) and Role Actions Matrix (BR-02, 5.5) and deny any unauthorized access request and display an access denied message to the user.
- **R08 \[C]:** The system must encrypt all booking records stored and transmitted that contain patient identity, patient contact, appointment type, assigned clinician, and no-show history according to the University IT cryptographic baseline (TBD-01, Appendix C).
- **R09 \[FR]:** The system must ensure that patient identity, patient contact, appointment type, assigned clinician, and no-show history are not visible in any reminder about appointments, showing only the neutral booking fields specified by F2 *(to be replaced by actual fields when F2 is done)*.


### 4.4 System Feature 4: No-Show and Late-Cancellation Handling

#### 4.4.1 Description and Priority
<!-- Provide a brief feature summary and priority level/ratings. -->

#### 4.4.2 Stimulus/Response Sequences
<!-- List user actions and corresponding system responses for this feature. -->

#### 4.4.3 Functional Requirements
<!-- Itemize detailed, testable functional requirements using unique IDs and TBD where pending. -->

- **R10:** 
- **R11:** 
- **R12:** 

### 4.5 System Feature 5: MediDesk Synchronization

#### 4.5.1 Description and Priority
<!-- Provide a brief feature summary and priority level/ratings. -->

#### 4.5.2 Stimulus/Response Sequences
<!-- List user actions and corresponding system responses for this feature. -->

#### 4.5.3 Functional Requirements
<!-- Itemize detailed, testable functional requirements using unique IDs and TBD where pending. -->

- **R13:** 
- **R14:** 
- **R15:** 

---

## 5. Other Nonfunctional Requirements

### 5.1 Performance Requirements
<!-- Specify quantitative performance targets, timing constraints, and rationale. -->

### 5.2 Safety Requirements
<!-- Specify loss/harm safeguards, prohibited actions, safety regulations, and certifications. -->

### 5.3 Security Requirements
<!-- Specify access/authentication rules, data protection/privacy controls, regulations, and certifications. -->

### 5.4 Software Quality Attributes
<!-- Specify measurable quality targets (e.g., availability, maintainability, usability) and trade-off priorities. -->

### 5.5 Business Rules
<!-- List operational/domain rules governing roles, eligibility, or workflows. -->

---

## 6. Other Requirements
<!-- Capture any remaining requirements (e.g., data migration, localization, legal, reuse) or custom sections. -->

---

## Appendix A: Glossary
<!-- Define domain terms, acronyms, and abbreviations used in the SRS. -->

---

## Appendix B: Analysis Models
<!-- Reference or embed diagrams/models such as DFDs, class diagrams, state diagrams, or ERDs. -->

---

## Appendix C: To Be Determined List
<!-- Maintain a numbered list of open TBD items to track until resolved. -->
