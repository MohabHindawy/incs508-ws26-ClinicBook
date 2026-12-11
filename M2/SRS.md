# Software Requirements Specification for ClinicBook

Version 2.0

Prepared by _Mohab Khaled, Ahmed Alaa, Mohammed Fady, Yassin Ahmed, Moaz Abozaid, Sam Shady, Yusuf Eser_

Koret elbo3bo3
	
11/12/2026

---

# Table of Contents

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
  - [4.4 System Feature 4: No-Show and Late-Cancellation Handling (removed in Itr2)](#44-system-feature-4-no-show-and-late-cancellation-handling-removed-in-itr2)
    - [4.4.3 Functional Requirements (removed in Itr2)](#443-functional-requirements-removed-in-itr2)
  - [4.5 System Feature 5: MediDesk Synchronisation](#45-system-feature-5-medidesk-synchronisation)
    - [4.5.1 Description and Priority](#451-description-and-priority)
    - [4.5.2 Stimulus/Response Sequences](#452-stimulusresponse-sequences)
    - [4.5.3 Functional Requirements](#453-functional-requirements)
  - [4.6 System Feature 6: Waitlist for Released Slots](#46-system-feature-6-waitlist-for-released-slots)
    - [4.6.1 Description and Priority](#461-description-and-priority)
    - [4.6.2 Stimulus/Response Sequences](#462-stimulusresponse-sequences)
    - [4.6.3 Functional Requirements](#463-functional-requirements)
- [5. Other Nonfunctional Requirements](#5-other-nonfunctional-requirements)
  - [5.1 Performance Requirements](#51-performance-requirements)
  - [5.2 Safety Requirements](#52-safety-requirements)
  - [5.3 Security Requirements](#53-security-requirements)
  - [5.4 Software Quality Attributes](#54-software-quality-attributes)
  - [5.5 Business Rules](#55-business-rules)
    - [BR-01: Data Visibility Matrix](#br-01-data-visibility-matrix)
    - [BR-02: Role Actions Matrix](#br-02-role-actions-matrix)
    - [BR-03: No-Show Time Frame (withdrawn)](#br-03-no-show-time-frame-withdrawn)
    - [BR-04: Late-Cancellation Time Frame (withdrawn)](#br-04-late-cancellation-time-frame-withdrawn)
    - [BR-05: Attendance History Retention (withdrawn)](#br-05-attendance-history-retention-withdrawn)
    - [BR-06: No-Show Correction Time Frame (withdrawn)](#br-06-no-show-correction-time-frame-withdrawn)
    - [BR-07: Booking Rules](#br-07-booking-rules)
    - [BR-08: Neutral Message Fields](#br-08-neutral-message-fields)
    - [BR-09: MediDesk Synchronisation Rules](#br-09-medidesk-synchronisation-rules)
    - [BR-10: Waitlist Rules](#br-10-waitlist-rules)
- [6. Other Requirements](#6-other-requirements)
- [Appendix A: Glossary](#appendix-a-glossary)
- [Appendix B: Analysis Models](#appendix-b-analysis-models)
- [Appendix C: To Be Determined List](#appendix-c-to-be-determined-list)

## Revision History

|Name|Date|Reason For Changes|Version|
|:--|:--|:--|:--|
|Mohab Khaled, Ahmed Alaa, Mohammed Fady, Yassin Ahmed, Moaz Abozaid, Sam Shady, Yusuf Eser|30/11/2026|Initial complete SRS release covering features F1–F5, business rules, traceability matrix, and prototype index.|1.0|
|Mohab Khaled, Ahmed Alaa, Mohammed Fady, Yassin Ahmed, Moaz Abozaid, Sam Shady, Yusuf Eser|11/12/2026|Itr2 (Milestone 2): feature F4 removed, feature F6 (waitlist) added, compound requirements split, inconsistencies fixed, all changes tagged [new], [modified] or [deleted].|2.0|

---

## 1. Introduction

### 1.1 Purpose

This Software Requirement Specification (SRS) shows the requirements needed for developing ClinicBook, an online appointment booking system for a University Health Center (UHC). It covers the full ClinicBook system.

### 1.2 Document Conventions

- The Requirements are numbered from R01 until R27, grouped under features F1 to F3, F5 and F6 in 'section 4' (F4 was removed in Itr2; its requirements stay in the document with the tag [deleted]). Business rules are numbered from BR-01 to BR-10 in 'section 5.5', open questions TBD-01 onwards are shown in 'Appendix C', and prototype screens are referred to by starting with P- in 'Section 6'.
- Each requirement is classified either as Functional (FR), non-functional (NFR) or as constraint (C).
- Each feature has a priority (high,medium or low) based on: ratings for Benefit, Penalty, Cost and Risk from 1 (lowest) to 9 (highest). The requirements inherit the priority of the feature they are listed under.
- Terms and abbreviations used are defined in 'Appendix A'
- Changes made in Itr2 are marked by a tag at the very start of the requirement line: [new], [modified] or [deleted]. A requirement without a tag is unchanged since Itr1. A deleted requirement keeps its ID and original text, and IDs are never reused.

### 1.3 Intended Audience and Reading Suggestions

This SRS is made for the project Stakeholders:

- **Dr. Miriam Kessler**: Head of the UHC and project client
- **Clinicians**: Dr. Samir Haddad (general physician) and Ms. Eva Lindgren (psychologist)
- **Ms. Jana Novak**: lead receptionist
- **Mr. Tobias Brandt**: university data protection officer (DPO)
- **Ms. Aylin Demir**: student union representative
- **Mr. Felix Wagner**: University IT
- **Developers and testers** (who will build and verify the system)

Document Organization:

- Section 2 gives an overview of the project, its users and the constraints.
- Section 3 contains the external interface requirements.
- Section 4 lists the 5 active system features (F1 to F3, F5 and F6) and their requirements; F4 appears only as a removed feature.
- Section 5 contains the non-functional requirements as well as the business rules (in 5.5) section 4 refers to.
- Section 6 has the requirement traceability matrix (in 6).
- Appendices: A is a glossary, B analysis models, and C lists the To Be Determined (TBD) questions.

Stakeholders should read sections 1,2 first and then features in section 4 and their business rules in section 5.5, at last they can also read Appendix C for the questions that havent been answered yet. Developers and Testers should read the full document, tests for each requirement in 6.

### 1.4 Product Scope

Currently appointments can only be done during a short window period by phone in the morning or to pass by yourself. In that period a lot of people call, more than what the line could handle, the reception team spends most of their day booking calls, and some people who book appointments don't even show up which are just lost slots. ClinicBook is an online booking system that students and university employees can use themselves.

ClinicBook gives a solution to this problem by letting students and employees book the appointments online. This helps us achieve these 4 business goals (BG):

- BG1: Receptionists spend less time on the phone booking calls.
- BG2: Less booked appointments will be missed since you can cancel your appointment online, and slots that are released by a cancellation can be refilled from a waitlist.
- BG3: Patients can find and book a suitable appointment without calling.
- BG4: Patients private medical information is protected as well as it is today or even better.

In scope: online booking, rescheduling and appointments cancellation, showing free slots, sending notifications and reminders for the appointment, reception and clinicians can view the schedule, offering released slots to waiting patients and keep in sync with MediDesk.

Out of scope: medical records, prescriptions, billing, video consultations and the recording of no-shows or late cancellations (removed in Itr2) are listed as out of scope since this version is just a booking system that still depends on MediDesk for getting these data.

### 1.5 References

- **ClinicBook Case Description:** UHC online appointment booking project case description (repository for the course). Describes the business situation, participants, business objectives (BG1-BG4), scope, and constraints.
- **Principle-Driven Requirements Engineering (PDRE) Lecture:** Course lecture slides and notes concerning requirements engineering principles, requirement smells, and requirement quality.
- **ClinicBook Prototype:** Prototype of the web-based application in the project repository (screens and simulations `P-Book` to `P-AcceptOffer` as described in Section 6).

---

## 2. Overall Description

### 2.1 Product Perspective

ClinicBook is a new web-based booking system for the University Health Center (UHC), which provides basic medical care to enrolled students and employees of a university in Berlin, adding the option to reserve appointments online.

It doesn't replace MediDesk. The doctors still use MediDesk to keep the medical records and manage their calendars and schedule. The two systems exchange booking data in both directions (F5, BR-09). When their availability differs, MediDesk's version is used (R14).

ClinicBook relies on 2 university systems: single sign on for login (R03); Students and employees must login with their university account, and the university mail server to send reminders (R04) and waitlist offers (R19).

### 2.2 Product Functions

ClinicBook provides five features, mentioned in Section 4:

- **F1 - Appointment Booking, Rescheduling and Canceling:** patients view available slots, they can as well book, reschedule or cancel their appointments.
- **F2 - Appointment Reminders:** reminders gets sent to the patients before their appointments to either confirm or cancel the appointment.
- **F3 - Role-Based Data Visibility:** each role can only see and access the data it is allowed to.
- **F5 - MediDesk Synchronisation:** the appointments timings and availability are kept in sync between the ClinicBook and MediDesk.
- **F6 - Waitlist for Released Slots:** patients who find no free slot can join a waitlist; when a booked slot is released, it is held for the longest-waiting patient, who is notified and can accept it.

F1 is the core function. F2 sends emails or reminders to people before an appointment. F3 controls and restricts what each role can see and do in the other features, F5 syncs the slots shown in F1 with MediDesk, and F6 offers the slots released by F1 to waiting patients.

### 2.3 User Classes and Characteristics

|**User class**|**Who**|**Frequency of use**|**Technical expertise**|**Privileges (BR-01, BR-02)**|
|:--|:--|:--|:--|:--|
|Patient|About 15,000 students and 2,500 university employees (assumed, 5.1)|Occasionally, a few times per semester; peaks on Monday mornings, in the first four weeks of the semester and in flu season (5.1)|Varies; general web users, many on smartphones|Book, reschedule and cancel own appointments; join and leave the waitlist; see own data only; see other slots only as free or taken|
|Receptionist|The reception team, led by Ms. Jana Novak|Daily, all day|Trained staff, familiar with UHC booking procedures|Book, reschedule and cancel for any patient; manage waitlist entries for any patient; see all appointments|
|General physician|Including Dr. Samir Haddad|Daily|Familiar with MediDesk|See own appointments; reschedule or cancel own appointments; cannot book; no contact details or waitlist data|
|Nurse|The UHC nurse|Daily|Familiar with MediDesk|See own nurse appointments and the appointments of paired physician(s); no actions|
|Psychologist|Ms. Eva Lindgren (short-term student counselling)|Daily|Familiar with MediDesk|See own appointments, including counselling bookings; reschedule or cancel own appointments; cannot book|

Patients and receptionists are the most important user classes, since BG1 and BG3 depend on patients booking by themselves instead of calling reception so the receptionists can focus on more important stuff.

### 2.4 Operating Environment

ClinicBook is an online system (website) that can be accessed through a web browser from any device, where patients log in with their university account. It works in sync with MediDesk (supported browsers and hosting environment: TBD-07).

### 2.5 Design and Implementation Constraints

- Everyone must log in using their existing university account through single sign-on (R03), except when confirming attendance via a one-time reminder link (R05).
- The system will process health-related data about identifiable people.
- The budget is limited and cannot be increased (TBD-08), so developers should reuse university services in their favor, such as sending reminders via university email instead of SMS or any other method that needs separate investment.

### 2.6 User Documentation

- A short online help page for patients available in German and English.
- A privacy notice for patients explaining what data ClinicBook stores, who can see it and how long it is kept.
- A user guide for reception and clinicians.

### 2.7 Assumptions and Dependencies

Assumptions UHC still has to confirm:

- booking rules and opening hours (BR-07)
- waitlist rules (BR-10, TBD-12)
- access rights are also assumed (BR-01,BR-02), as is the nurse–physician pairing (BR-07, TBD-13)
- MediDesk can be reached by ClinicBook for the exchange defined in BR-09. How MediDesk exposes its calendar is still open (TBD-04).
- we also assumed that every patient has an active working university account
- The doctors or Clinicians keep their MediDesk calendar updated.
- The planning volumes and peak periods in Section 5.1 are our assumptions, since the case leaves them open (TBD-10).

Dependencies: ClinicBook depends on MediDesk for the clinicians' calendars and on University IT for the university login and reminders sent via mails.

---

## 3. External Interface Requirements

### 3.1 User Interfaces

- ClinicBook offers an interface for patients, reception, and clinicians in German and English (4.1.1).
- Patients can log in, see available slots, and book, reschedule, and cancel their own appointments (R01–R03, R16, R17).
- Receptionists can book, reschedule, and cancel appointments for any patient and manage waitlist entries for them. General physicians and the psychologist can see their own appointments and reschedule or cancel them, but they cannot book. Nurses can only see their own nurse appointments and the appointments of their paired physicians (BR-01, BR-02).
- A user sees only those screens and information that his/her role permits him/her to see. All other requests are denied (R07).
- The interface is usable both from desktop and mobile browsers (2.4).

### 3.2 Hardware Interfaces

- ClinicBook has no hardware interface. Users need a device with a web browser and an internet connection.

### 3.3 Software Interfaces

- **MediDesk:** The practice management application used by UHC to manage schedules for its clinicians. ClinicBook sends and receives information regarding appointments and availability in both directions via this service using only the BR-09 data items. Medical records are not exchanged. Interface specifications: TBD-04.
- **University single sign-on:** ClinicBook directs the user to the University’s login page and receives the authenticated identity (R03). Attributes and protocol: TBD-11.
- **University mail server:** ClinicBook passes it reminders and waitlist offers for distribution to patient accounts at the university (R04, R19). Information exchange is limited to neutral data (BR-08, R09). Method of submission: TBD-11.

### 3.4 Communications Interfaces

- Users access ClinicBook via their web browser. The communication is encrypted in transit (R08).
- ClinicBook and the University Single Sign-On system exchange user login details at the time a user accesses ClinicBook or clicks on the Cancel link in a reminder or the Accept link in a waitlist offer (R03, R25, R20).
- ClinicBook sends emails to the University email server (R04, R19).
- ClinicBook and MediDesk exchange data as defined in BR-09 (R13), encrypted in transit (R08). In case of failure, there will be a retry and reporting as specified in BR-09 and R15. Protocol and authentication: TBD-04.

---

## 4. System Features

### 4.1 System Feature 1: Appointment Booking, Rescheduling and Canceling

#### 4.1.1 Description and Priority

**Priority: High (Benefit 9, Penalty 9, Cost 6, Risk 5)**

Patients (students and staff members of the university) use ClinicBook for finding a vacant slot and scheduling, changing or cancelling the appointment without calling reception. Reception can do this on behalf of the patient (BR-02). This is how the project provides BG1 and BG3.

Appointment types, lengths, working hours, booking time period and patient limits are defined in BR-07 (Section 5.5). Logging in requires the University account (R03). ClinicBook is provided in German and English; the language chosen by the patient is used everywhere, including F2 reminders. The expected usage rates and peak times are presented in Section 5.1.

Keeping availability current is F5, who sees what is F3, and offering released slots to waiting patients is F6 (R18).

#### 4.1.2 Stimulus/Response Sequences

**Stimulus 1:** A user logs into ClinicBook.  
**Response:** The system will redirect the user to the University login (R03).

**Stimulus 2:** A user, authorised by BR-02, clicks on 'Book appointment' and a specific type of appointment.  
**Response:** The system will show the availability of that type of appointment within the BR-07 booking window. Patients can only view other users' slots as free and booked (BR-01 exception).

**Stimulus 3:** The user picks a slot and confirms.  
**Response:** If the appointment complies with BR-07, then the system will book the appointment and show the confirmation details including the date, time, type and booking number. If not, the system will reject the booking and explain what BR-07 rule did not comply.

**Stimulus 4:** The user selects 'Reschedule' for an already existing appointment and chooses another available slot of the same type.  
**Response:** The system will reschedule the appointment, releases the previously booked slot as defined in R18 and shows the updated confirmation (R02).

**Stimulus 5:** The user clicks on 'Cancel' from the 'My Appointments' page or from the reminder link (R25) and confirms.  
**Response:** The system will cancel the appointment and release the slot as defined in R18 (R23).

#### 4.1.3 Functional Requirements

R01 (FR, F1): The system must provide the functionality for the user authorized under BR-02 to see available slots and make an appointment for the patient provided that the slot lies within the BR-07 opening hours and booking window and the booking stays within the BR-07 per-patient limits.

[modified] R02 (FR, F1): The system must offer the capability to reschedule the appointment of the user authorized in BR-02, until its start time, to another available slot of the same type in the BR-07 booking window. The previously booked slot must be processed as stated in R18. In case of rescheduling failure, the appointment must not be changed.

[modified] R03 (C, F1): All ClinicBook users must use the University single sign-on authentication except for the patient who will be confirming their attendance through the link in the appointment reminder (R05). ClinicBook must not store passwords, and users without an active University account must not have access to the system (reception and clinician accounts: TBD-03).

[new] R23 (FR, F1): The system must offer the capability to cancel the appointment of the user authorized in BR-02 until its start time. The freed slot must be processed as stated in R18.

### 4.2 System Feature 2: Appointment Reminders

#### 4.2.1 Description and Priority

**Priority: High (Benefit 8, Penalty 7, Cost 3, Risk 3)**

ClinicBook sends an e-mail reminder to the patient before every clinic appointment and allows patients to confirm their attendance to avoid empty appointments. This is how the project implements BG2.

The reminders will be sent to the e-mail address of the patient at the university (R04). E-mails were selected due to the fact that all the patients have them, and it costs nothing to send them under the fixed budget. The reminders will include only these neutral fields: date, time, UHC location and booking number. It will not include name, type of appointment, or clinician (R09). The language used is defined by the patient setting under F1.

Cancelling, even from the reminder, is F1 (R23). Confidentiality of the reminder is F3 (R09). Offering freed slots to waiting patients is F6.

#### 4.2.2 Stimulus/Response Sequences

**Stimulus 1:** There is an appointment in 48 hours.  
**Response:** The system will send the first reminder containing the neutral fields (4.2.1) and the links 'Confirm attendance' and 'Cancel' (R04, R05, R25).

**Stimulus 2:** The patient opens the link 'Confirm attendance' before the appointment starts.  
**Response:** The system will confirm the appointment without logging in and show the confirmation page containing only the neutral fields (R05).

**Stimulus 3:** The patient opens the 'Cancel' link.  
**Response:** The system will require logging in (R03) and open the cancellation procedure of R23.

**Stimulus 4:** There is an appointment in 3 hours.  
**Response:** The system will send the second reminder containing only the neutral fields (R04).

**Stimulus 5:** There is a cancellation or rescheduling of the appointment (R23, R02).  
**Response:** The system will withdraw the pending reminders and, if there is a rescheduling, create new reminders at the new time (R24).

#### 4.2.3 Functional Requirements

[modified] R04 (FR, F2): The system must remind the patient of his appointment through the university email 48 hours and 3 hours before each appointment scheduled, in the language chosen in F1. A reminder whose sending time has already passed at the time of booking must not be sent.

[modified] R05 (FR, F2): The 48-hour reminder must include a one-time use 'Confirm attendance' link. Clicking on this link before the start time of the appointment must confirm attendance without login and display only the neutral fields (BR-08). Clicking on this link for the second time or after the start time of the appointment must be refused, and the appointment must remain unchanged.

R06 (NFR, F2): At least 99% of reminder emails sent in a month to University mail server must be delivered within 10 minutes of the scheduled time.

[new] R24 (FR, F2): In case of an appointment being cancelled (R23) or rescheduled (R02), the system must withdraw the pending reminders about the appointment and in the case of rescheduling, generate the reminders specified in R04 at the new start time.

[new] R25 (FR, F2): The 48-hour reminder must include the 'Cancel' link. Opening the link must require logging into the University account (R03) and then display the cancellation feature of R23.

### 4.3 System Feature 3: Role-Based Data Visibility

#### 4.3.1 Description and Priority

**Priority: High (Benefit 8, Penalty 9, Cost 5, Risk 6)**

Access rights define what each role (patient, receptionist, general physician, nurse, psychologist) can access and perform to ensure that only information related to the appointment is accessible and nothing personal is revealed regarding the patient. This is how the project ensures the delivery of BG4.

The visibility and actions allowed are defined in BR-01 and BR-02 (Section 5.5). Booking record is encrypted while storing and transmitting (R08), reminders, confirmation pages and waitlist offers sent are devoid of any identifying or sensitive information (R09). Retention of waitlist entries is BR-10.

The visibility of waitlist entries is defined here. The waitlist behaviour is F6.

#### 4.3.2 Stimulus/Response Sequences

**Stimulus 1:** The authenticated user requests to view the booking details for which he/she is authorized to view per BR-01 (Section 5.5).  
**Response:** The system will display only the data fields that BR-01 allows for the user's role (R07, R08).

**Stimulus 2:** The authenticated user tries to view the data field or perform any action (booking, rescheduling, cancellation, or waitlist management), which is not allowed for the user’s role according to BR-01 or BR-02 (Section 5.5).  
**Response:** The system will refuse the operation and display an access denied message (R07).

**Stimulus 3:** Triggering of feature F2 or F6 results in the generation of an outbound appointment reminder or waitlist offer for an existing booking or held slot.  
**Response:** The system will include only the neutral fields defined in 4.2.1 and no identity, contact, appointment type or clinician (R09).

#### 4.3.3 Functional Requirements

R07 (FR, F3): The system must only display data which is permitted by BR-01 based on user's role, allow users only those actions that are permitted by BR-02 and reject any other request with access denied message.

[modified] R08 (NFR, F3): All booking entries and all waitlist entries containing patient identification, patient contact information, appointment type, or clinician must be encrypted both during storage and transfer in accordance with the University IT cryptographic baseline (TBD-01).

[modified] R09 (FR, F3): The system must deliver reminders (R04), confirmation pages (R05), and waitlist offers (R19) comprised solely of the neutral data fields specified in BR-08. These must not contain patient identification, patient contact information, appointment type, or clinician.

### 4.4 System Feature 4: No-Show and Late-Cancellation Handling (removed in Itr2)

**Status:** _Removed in Itr2._ The functionality itself, along with its description, stimulus/response actions, and business rules BR-03 to BR-06 have been removed. Rationale: the project focuses its limited budget on preventing lost slots by using reminders (F2) and filling up released slots (F6), rather than tracking and penalizing missed appointments. There is no requirement currently which depends on F4. The ID F4 is not reused.

#### 4.4.3 Functional Requirements

The requirements keep their ID and description for traceability. They are not used.

[deleted] R10 (FR, F4): The system must record an appointment in the patient's attendance history as a no-show if arrival is not marked within the BR-03 time frame, and as a late cancellation if the patient cancels or reschedules within the BR-04 time frame. Cancellations and reschedulings by reception or clinicians must not be recorded as late.

[deleted] R11 (FR, F4): If a receptionist marks an arrival for an appointment marked as a no-show within the BR-06 correction time frame, the system must remove the no-show, mark the appointment as arrived and retain the warning sent. Beyond this time frame, the system must deny changing it and display that the time frame has lapsed.

[deleted] R12 (FR, F4): Upon recording a no-show (R10), the system must email the patient a missed-appointment warning that complies with R09. It must not send a warning for a late cancellation.

### 4.5 System Feature 5: MediDesk Synchronisation

#### 4.5.1 Description and Priority

**Priority: High (Benefit 8, Penalty 8, Cost 7, Risk 7)**

ClinicBook exchanges appointment and availability information with MediDesk, the practice management system of UHC in which clinicians manage their schedules, so that both the systems have the same schedule and there are no double bookings. That is how the project meets BG1 and BG3 requirements, since patients can only book available times.

The direction of exchange, the propagation time, the data exchanged, conflict winner and the retry logic are specified in BR-09 (Section 5.5). Only booking information crosses the boundary and no patient medical records (Sections 1.4, 3.3). The interface is specified in Sections 3.3 and 3.4 and the exchange is secured with encryption (R08).

F1 is how the availability is presented for booking, F3 is who sees the availability and F6 is the waitlist, whose held slots are synchronised as taken and whose entries are kept within ClinicBook.

#### 4.5.2 Stimulus/Response Sequences

**Stimulus 1:** Availability in ClinicBook or in MediDesk is altered.  
**Response:** The system will automatically alter the availability in the other system within the BR-09 propagation time (R13).

**Stimulus 2:** Availability in ClinicBook and MediDesk is different for the same slot.  
**Response:** The system will use the availability from MediDesk to alter its own availability (R14). In case there is already a booking or hold in the slot, the system will maintain it and alert reception (R26).

**Stimulus 3:** Synchronisation attempt has failed.  
**Response:** The system will retry as per BR-09 and, after 3 failed retries, show an error to reception (R15).

**Stimulus 4:** Connection to MediDesk has been restored.  
**Response:** The system will remove the error and synchronise all changes (R27).

#### 4.5.3 Functional Requirements

R13 (FR, F5): The system must propagate any change made to an appointment or availability in either system to the other within the BR-09 propagation time, propagating only the BR-09 data items.

[modified] R14 (FR, F5): If there is a discrepancy between the availability of a particular time slot in ClinicBook and MediDesk, where the time slot is not booked or held in ClinicBook, the system must adopt the availability in MediDesk and update its records accordingly.

[modified] R15 (FR, F5): If there is a failed synchronisation process, the system must retry as defined in BR-09 (at intervals of one minute without any limit) and must present an error message to reception after three failed retries.

[new] R26 (FR, F5): If there is a discrepancy between the availability of a particular time slot in MediDesk and ClinicBook, and the time slot is booked or held in ClinicBook, the system must retain the booking or hold and notify reception of the discrepancy.

[new] R27 (FR, F5): Upon successful synchronisation after a failure, the system must remove the error message presented to reception and apply the pending changes in the sequence they were done (BR-09).

### 4.6 System Feature 6: Waitlist for Released Slots

#### 4.6.1 Description and Priority

**Priority: Medium (Benefit 6, Penalty 4, Cost 5, Risk 4)**

Patients that cannot find an available time slot for the desired appointment type may be added to a waiting list. Once a booked time slot becomes available due to a cancellation or a rescheduling (F1), the system will hold the slot for the patient that has been waiting for the longest period, notify the patient via e-mail and book the slot for the patient provided that the patient agrees. Otherwise, the slot is offered to the next patient on the waiting list until it becomes available to all patients.

The constraints (maximum entries, hold duration, minimum lead time, ordering, retention) are defined in BR-10 (Section 5.5). Booking limits and booking window are BR-07 while the message structure is BR-08. Hold status is reflected in the calendar as taken to everyone else and synchronized in MediDesk as unavailable (F5, BR-09). Access to the waitlist entries is F3 (BR-01, BR-02). Since the waitlist entry shows what kind of appointment the patient is waiting for (such as counselling), waitlist entries are treated with similar security as bookings (R08) and offer neutral fields only (R09).

#### 4.6.2 Stimulus/Response Sequences

**Stimulus 1:** The user authorised by BR-02 selects 'Join waitlist' for a particular type of appointment and date range.  
**Response:** If there is no free slot of that particular type in the selected date range, then the system will create the entry and display confirmation (R16). In case there is a free slot available, then the system will display the free slots and will not make any entry. In case the BR-10 maximum is achieved, then the system will reject the request (R16).

**Stimulus 2:** The user authorised by BR-02 selects 'Leave waitlist' for an existing entry.  
**Response:** The system will delete the entry and will display confirmation (R17).

**Stimulus 3:** A booked slot is released by a cancellation or a reschedule (R23, R02).  
**Response:** If a suitable entry exists and the slot starts at least the BR-10 minimum lead time after the release, the system will hold the slot for the suitable entry with the earliest join time, display it as taken to all other users (R18) and send the offer e-mail (R19). Otherwise the system will make the slot available for booking immediately (R18).

**Stimulus 4:** The patient clicks the 'Accept' link in the offer before the hold expires.  
**Response:** The system will ask for the University login (R03). Provided the BR-07 limitations have not been violated yet, the system will book the slot, delete the entry and confirm the booking (R20). Otherwise the system will decline the booking and notify the patient about the particular limitation of BR-07 that has been violated (R20).

**Stimulus 5:** The hold duration ends without acceptance.  
**Response:** The system will release the hold and process the slot again for the next eligible entry, or make it available for booking immediately if there is none (R21).

#### 4.6.3 Functional Requirements

[new] R16 (FR, F6): The system must provide the capability for the authorised user of BR-02 to create a waitlist entry for a patient, which consists of appointment type and date range within the BR-07 booking window of that appointment type, only if there is no free slot of that appointment type within that date range and the number of active waitlist entries for the patient is less than the BR-10 maximum. Otherwise, the system must reject the request and identify which of the above conditions is not fulfilled.

[new] R17 (FR, F6): The system must provide the capability for the authorised user of BR-02 to delete an active waitlist entry for a patient at any time.

[new] R18 (FR, F6): When a booked slot is released by a cancellation (R23) or a reschedule (R02), the system must, if at least one active waitlist entry matches the slot's appointment type and date range, belongs to a patient who stays within the BR-07 limits, and the slot starts at least the BR-10 minimum lead time after the release, hold the slot for the matching entry with the earliest join time for the BR-10 hold duration, assign it a booking number, display it as taken to all other users and propagate it to MediDesk as unavailable (R13). Otherwise, the system must make the slot available for booking immediately.

[new] R19 (FR, F6): If the system places a hold (R18), the system must send an offer e-mail to the patient at the patient's university e-mail address in the language set in F1 including only the BR-08 fields and an 'Accept' link.

[new] R20 (FR, F6): If the 'Accept' link of an offer is accessed prior to the expiry of the hold, the system must request University login (R03), and if the logged-in person is the patient for whom the slot is held and the booking stays within the BR-07 limits, the system must convert the hold into a booking and delete the waitlist entry and display the booking confirmation. Otherwise, the system must reject it and provide the reason.

[new] R21 (FR, F6): In case of non-acceptance of the hold, the system must release the hold and process the slot as per R18, but exclude the entry for which the hold expired, only if the slot still satisfies the BR-10 minimum lead time. Otherwise, the slot must be made available for booking straight away.

---

## 5. Other Nonfunctional Requirements

### 5.1 Performance Requirements

Planning volume: 15,000 students and 2,500 university employees. Peaks: Monday mornings, the first four weeks of each semester, and flu season (Nov–Feb) (TBD-10).

### 5.2 Safety Requirements

ClinicBook is a booking system and gives no medical advice or care. The harm it could cause is a lost or wrong booking, or exposed appointment data. The safeguards below are enforced by the requirements cited. This section adds no numbered requirements.

- **Failed changes:** a booking change that cannot be completed leaves the original appointment unchanged (R02).
- **Interrupted MediDesk connection:** changes made while MediDesk is unreachable are kept and synchronised in order once it returns (R27). No booked appointment is removed to resolve a conflict (R26).
- **Double booking:** reduced by keeping availability the same in both systems (R13, BR-09). Conflicts that still occur are resolved by R14 and R26. A slot held for a waitlist offer is shown as taken to everyone else (R18).
- **Sensitive bookings:** counselling bookings are hidden from roles that do not need them (BR-01) and never appear in reminders or waitlist offers (R09).

### 5.3 Security Requirements

This section adds no numbered requirements. It points to the ones that carry each concern.

- **Authentication:** Every user logs in through the University single sign-on, and ClinicBook stores no passwords (R03), the only unauthenticated action allowed is confirming attendance through a one-time reminder link (R05).
- **Access control:** BR-01 and BR-02 are enforced by the server on every request, not only by hiding screens in the interface (R07).
- **Data protection:** booking records are encrypted in storage and in transit (R08, TBD-01). Reminders, confirmation pages and waitlist offers carry only the neutral fields (R09, BR-08). Waitlist entries stay in ClinicBook and are never sent to MediDesk (BR-09). Retention of waitlist entries is BR-10 (TBD-12). Whether patient identity may be sent to MediDesk is TBD-05.
- **Regulations:** ClinicBook handles health-related data about identifiable people (Known Constraint). The university is in Berlin, so GDPR is expected to apply, together with the university's privacy policies. The applicable regulations and policies are to be confirmed (TBD-09).
- **Certifications:** none are stated in the case.

### 5.4 Software Quality Attributes

No numbered requirements are added here. Every point is supported by the requirement or rule stated. Figures in parentheses are our planning assumptions (TBD-10).

- **Usability:** a new patient can find a free slot and make an appointment without calling reception (BG3). Test: in a prototype test, 4 out of 5 new patients will be able to make an appointment independently within 3 minutes (assumed). Language and devices are in 4.1.1 and 2.4, 3.1 respectively.
- **Reliability:** a failed attempt to change a booking does not affect the initial appointment (R02), and changes made when MediDesk is unavailable are applied once it becomes available (R27). Availability: at least 99% of opening hours per month (assumed).
- **Maintainability:** all values used in business rules (time intervals, booking restrictions, synchronization settings) are set in BR-07, BR-09 and BR-10, which makes a business rule change just one change in one place.
- **Priorities:** where priorities conflict, confidentiality and data integrity (R07–R09, R02, R15, R27) precede response time (5.1).

### 5.5 Business Rules

#### BR-01: Data Visibility Matrix

_Used by: F1, F2, F3, F6_

|**Data Item**|**Patient**|**Receptionist**|**General Physician**|**Nurse**|**Psychologist**|
|---|---|---|---|---|---|
|Appointment time and slot|All*|All|Own|Own|Own|
|Appointment type|Own|All|Own|Own|Own|
|Assigned clinician|Own|All|Own|Own|Own|
|Patient identity (name, university ID)|Own|All|Own|Own|Own|
|Patient contact details|Own|All|None|None|None|
|Waitlist entries|Own|All|None|None|None|
|Counselling booking indicator|Own|All|None|None|Own|

#### BR-02: Role Actions Matrix

_Used by: F1, F3, F6_

|**Action**|**Patient**|**Receptionist**|**General Physician**|**Nurse**|**Psychologist**|
|---|---|---|---|---|---|
|Book|Own|All|None|None|None|
|Reschedule|Own|All|Own|None|Own|
|Cancel|Own|All|Own|None|Own|
|Join or leave waitlist|Own|All|None|None|None|

**Legend for BR-01 and BR-02**

- **All:** Full visibility of, or permission to act on, the data item across all appointments. _Patient exception (Appointment time and slot):_ For slots belonging to other users, patients see only binary availability (free or taken), with no patient, clinician, or appointment-type details exposed.
    
- **Own:** Access limited to appointments directly tied to the authenticated user's role:
    
    - **Patient:** Appointments booked by or for that patient.
    - **General Physician & Psychologist:** Appointments where that clinician is the assigned provider.
    - **Nurse:** Appointments assigned to that nurse (BR-07), together with appointments assigned to the general physicians who have been paired with that nurse.
- **None:** No visibility of the data item and no permission to perform the action.
    

**Rationales**

- Receptionists see counselling bookings because they handle phone and walk-in bookings and learn the appointment type regardless.
- Receptionists can book on behalf of patients who phone or walk in.
- Clinicians do not record visit outcomes because ClinicBook is strictly a booking system; clinical documentation stays in MediDesk.
- Waitlist entries reveal which appointment type a patient is waiting for (for example counselling), so only that patient and reception can see or manage them.
- Physicians as well as the psychologist can reschedule or cancel their own appointments (for example, when they are unavailable) but do not book, since booking stays with patients and reception.

#### BR-03: No-Show Time Frame (withdrawn)

_Withdrawn in Itr2 together with F4. Original rule kept for traceability: an appointment is classified as a no-show if a receptionist has not marked arrival within 20 minutes after the scheduled slot start time._

#### BR-04: Late-Cancellation Time Frame (withdrawn)

_Withdrawn in Itr2 together with F4. Original rule kept for traceability: a patient-initiated cancellation or rescheduling made 3 hours or less before the scheduled slot start time is classified as a late cancellation._

#### BR-05: Attendance History Retention (withdrawn)

_Withdrawn in Itr2 together with F4. Original rule kept for traceability: late cancellations, arrival data and warning logs deleted after 90 days; no-show records deleted after 12 months. Retention of waitlist entries is now BR-10._

#### BR-06: No-Show Correction Time Frame (withdrawn)

_Withdrawn in Itr2 together with F4. Original rule kept for traceability: a receptionist may mark arrival for a recorded no-show until 23:59 on the day of the appointment._

#### BR-07: Booking Rules

_Used by: F1, F5, F6_

|**Appointment Type**|**Duration**|**Last Slot Start**|**Booking Window**|
|---|---|---|---|
|General consultation|15 min|15:45|1 h to 14 days ahead|
|Nurse appointment|15 min|15:45|1 h to 14 days ahead|
|Counselling|50 min|15:10|1 h to 28 days ahead|

- **Opening hours:** Mon–Fri, 08:00–16:00.
- **Per-patient limit:** Maximum 2 future appointments at a time, of which at most 1 may be a counselling appointment.
- **Nurse pairing:** Each nurse is paired with one or more general physicians, and the pairing is maintained by the UHC and is used for the 'Own' visibility of nurses in BR-01 (TBD-13).

#### BR-08: Neutral Message Fields

_Used by: F2, F3, F6_

Outgoing reminders, confirmation pages and waitlist offers contain only: date, time, UHC location and booking number.

#### BR-09: MediDesk Synchronisation Rules

_Used by: F5_

|**Rule**|**Value**|
|---|---|
|Direction|Two-way: appointments and availability in both systems|
|Propagation time|Within 60 seconds of the change|
|Data items that cross|Slot date, time and duration, appointment type, assigned clinician, booking status (booked, confirmed, held), booking number, patient identity (name, university ID) (TBD-05)|
|Data that never crosses|Patient contact details, waitlist entries|
|Conflict winner|MediDesk, for availability|
|Retry|Every 1 minute, without a limit, the error is shown to reception after 3 failed retries|
|Recovery|Pending changes are applied in the order they occurred; the error is cleared once an exchange succeeds|

#### BR-10: Waitlist Rules

_Used by: F3, F6_

|**Rule**|**Value**|
|---|---|
|Entry content|Appointment type, date range within the BR-07 booking window of that type, join time|
|Join condition|Only if no free slot of that type exists in the date range (R16)|
|Maximum active entries|3 per patient (assumed, TBD-12)|
|Order of offers|Earliest join time first|
|Hold duration|15 minutes (assumed, TBD-12)|
|Minimum lead time for an offer|The slot must start at least 2 hours after the release (assumed, TBD-12)|
|Effect of a hold|The slot is shown as taken to all other users and synchronised to MediDesk as unavailable (BR-09)|
|Repeat offers|An entry is not offered again a slot whose hold for that entry has ended without acceptance|
|End of an entry|The entry is deleted when the offer is accepted, when it is deleted (R17), or when its date range has ended (retention to be confirmed, TBD-12)|

---

## 6. Other Requirements

These are issues which are not covered in Sections 3 to 5. This section does not add any additional requirements.

- **Language:** ClinicBook is available in German and English. Language chosen by the patient is relevant for the whole interface and for all emails sent to the patient (4.1.1, R04).
- **Time zone:** times are given in UHC's local time (Berlin). _(This is our proposal, because the case does not give any information on this.)_
- **Legal:** ClinicBook processes personal health data of identifiable individuals. GDPR and university's privacy policy are expected to be applicable (TBD-09).
- **Retention:** waitlist entries are deleted as defined in BR-10 (TBD-12) and are never forwarded to MediDesk (BR-09).
- **Data stored:** ClinicBook stores booking information only, hence no clinical notes or diagnoses are stored (Sections 1.4, 2.1). The privacy notice states what data is stored, by whom, and for how long (2.6).
- **Re-use:** ClinicBook reuses the University single sign-on (R03) and the University mail server (R04, R19); therefore, there is no need to purchase any other login and SMS service (2.5).
- **Data migration:** there is no previous version of ClinicBook; hence no migration from any such version is required. How appointments in MediDesk at go-live are moved to ClinicBook is addressed in TBD-04.
- **Budget & Deadline:** budget and deadline remain to be confirmed (TBD-08).

This table maps every requirement to its feature, class, case description source, prototype functionality and verification test. It defines no new requirements.

| ID      | Status   | Class | Feature | Case Trace                                                                                                                                                   | Prototype Trace                                                       | Verification Test                                                                                                                                                                                                                                                                                                                                                 |
| :------ | :------- | :---- | :------ | :----------------------------------------------------------------------------------------------------------------------------------------------------------- | :-------------------------------------------------------------------- | :---------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| **R01** | -        | FR    | F1      | In Scope ("Booking ... appointments", "Viewing available appointment slots"); BG1, BG3                                                                       | `P-Book`, `P-Slots`, `P-Confirm`                                      | Making an appointment for counselling in 27 days' time is okay. Making an appointment for a general consultation in 15 days' time or in 30 minutes' time is not allowed. A third future appointment or a second future counselling appointment is also not allowed. A receptionist making an appointment for a patient is okay. A nurse booking is refused (R07). |
| **R02** | modified | FR    | F1      | In Scope ("changing ... appointments"); BG1, BG3                                                                                                             | `P-MyAppointments`, `P-Reschedule`, `P-CancelConfirm`                 | Rescheduling a nurse appointment can give nurse appointments only. A patient rescheduling 2 hours before the start succeeds. Rescheduling after the start time is refused. A reschedule to a slot taken at the same moment fails and the original appointment is kept. The previously booked slot is handled as defined in R18.                                   |
| **R03** | modified | C     | F1      | Known Constraint ("Patients must log in using their existing university account"); University IT                                                             | `P-Login`                                                             | Opening ClinicBook redirects to the University SSO page. Deactivated test user account is rejected. There is no ClinicBook login form or password box for any user. Reception and Clinician user accounts: TBD-03.                                                                                                                                                |
| **R04** | modified | FR    | F2      | In Scope ("Sending appointment reminders"); BG2                                                                                                              | `P-ReminderEmail`                                                     | An appointment scheduled 5 days ahead will send out two emails (48 h and 3 h). An appointment scheduled 24 hours ahead will send out only one email (3 h). An English-speaking patient will receive English emails.                                                                                                                                               |
| **R05** | modified | FR    | F2      | In Scope ("Sending appointment reminders"); BG2                                                                                                              | `P-ReminderEmail`, `P-Confirmed`                                      | Clicking Confirm confirms the appointment without login and shows only the neutral fields (BR-08). Clicking the same link a second time does nothing. Clicking after the start time is refused.                                                                                                                                                                   |
| **R06** | -        | NFR   | F2      | BG2 (a late reminder cannot prevent a missed appointment)                                                                                                    | `P-SendLog` (simulated mail log with scheduled and actual send times) | Compare scheduled vs actual dispatching time in one month period or during 1,000 reminders load test. The test fails if less than 99% of the emails were dispatched to the University mail server in 10 minutes.                                                                                                                                                  |
| **R07** | -        | FR    | F3      | BG4; Left Open ("Which data each user group may see"); In Scope ("Reception and clinician views of the schedule"); DPO, Reception, Clinicians, Student Union | `P-RoleSwitcher`, `P-Schedule`, `P-AccessDenied`                      | A role change highlights the areas accessible by BR-01 (the general physician can see no sign of counselling booking; the patient can see the slots of other users only as occupied or free, a nurse can see only their own nurse appointments and the slots of paired physicians). An operation not allowed by BR-02 (a nurse booking a patient) is denied.      |
| **R08** | modified | NFR   | F3      | BG4; Known Constraint ("health-related data about identifiable people"); DPO, University IT                                                                  | `P-EncryptionStatus` (back-end / configuration view)                  | Check network traffic and booking record and waitlist entry storage against the University IT cryptographic standard (TBD-01). Failure if any patient identifier, contact information, appointment type or clinician is stored or communicated in the clear.                                                                                                      |
| **R09** | modified | FR    | F3      | BG4; Known Constraint (sensitive counselling bookings); DPO, Psychologist, Student Union                                                                     | `P-ReminderEmail`, `P-Confirmed`, `P-OfferEmail`                      | Fire a reminder for counselling (R04), a confirmation form (R05) and a waitlist offer for a counselling slot (R19). It fails if there is any indication of patient identification, contact information, appointment category or doctor in any of these. A counselling slot triggers the same message as a general one.                                            |
| **R10** | deleted  | FR    | F4      | BG2; Left Open ("How no-shows are handled", "Booking and cancellation rules")                                                                                | removed with F4                                                       | If the clock is advanced by 21 minutes from the start time without any indication of arrival, it is recorded as a no-show; if the patient arrives at 19 minutes, there will be no record. If the patient cancels 3 hours before the start time, it will be recorded as late, but if canceled 3 hours 1 minute before, there will be no record.                    |
| **R11** | deleted  | FR    | F4      | BG2; Left Open ("How no-shows are handled"); Receptionist and Student Union fairness concerns                                                                | removed with F4                                                       | A receptionist marks arrival for a no-show at 23:59 on the appointment date: the no-show is removed, the appointment is marked as arrived, and any warning already issued remains. Attempting this at 00:00 on the next day is declined because the correction time frame has expired. A non-receptionist attempting this is denied (R07).                        |
| **R12** | deleted  | FR    | F4      | BG2; BG4; Left Open ("How no-shows are handled")                                                                                                             | removed with F4                                                       | A no-show will receive an email warning with just the neutral fields. A late cancellation will not receive any warning at all.                                                                                                                                                                                                                                    |
| **R13** | -        | FR    | F5      | Scope Hints ("ClinicBook to work with MediDesk"); Left Open ("How ClinicBook and MediDesk exchange data"); BG1, BG3                                          | `P-Sync`                                                              | A booking in ClinicBook appears in MediDesk within the BR-09 propagation time, and a calendar change in MediDesk appears in ClinicBook within the same time.                                                                                                                                                                                                      |
| **R14** | modified | FR    | F5      | Context (MediDesk is where clinicians "manage their calendars"); Left Open ("How ClinicBook and MediDesk exchange data")                                     | `P-Conflict`                                                          | Availability is set to be different for the same free time slot in both systems: ClinicBook uses the availability of MediDesk.                                                                                                                                                                                                                                    |
| **R15** | modified | FR    | F5      | Left Open ("How ClinicBook and MediDesk exchange data")                                                                                                      | `P-SyncError`                                                         | ClinicBook retries every minute without a limit (BR-09) and displays an error to the receptionist after the 3rd failed retry.                                                                                                                                                                                                                                     |
| **R16** | new      | FR    | F6      | SRS 1.4 problem statement (lost slots); BG2, BG3                                                                                                             | `P-WaitlistJoin`                                                      | A patient joins the waitlist for counselling when no counselling slot is free: accepted. The same request while a free slot exists, or as a 4th active entry, is refused with the reason. A receptionist adds an entry for a patient: accepted. A nurse adding an entry is refused (R07).                                                                         |
| **R17** | new      | FR    | F6      | SRS 1.4 problem statement (lost slots); BG2, BG3                                                                                                             | `P-WaitlistJoin`                                                      | A patient deletes an active entry: it disappears. A receptionist deletes an entry for a patient: it disappears.                                                                                                                                                                                                                                                   |
| **R18** | new      | FR    | F6      | SRS 1.4 problem statement (lost slots); BG2, BG3; F5 interplay                                                                                               | `P-SlotRelease`, `P-Sync`                                             | Cancel a slot 5 hours ahead with two matching entries: the slot is held for the earlier entry, shows as taken to others and as unavailable in the MediDesk view. Cancel a slot 90 minutes ahead (below the 2-hour lead time) or with no matching entry: the slot is available immediately. An entry whose patient already has 2 future appointments is skipped.   |
| **R19** | new      | FR    | F6      | SRS 1.4 problem statement (lost slots); BG2, BG3; BG4                                                                                                        | `P-OfferEmail`                                                        | A hold sends one e-mail in the patient's language with date, time, UHC location, booking number and an Accept link, and nothing else.                                                                                                                                                                                                                             |
| **R20** | new      | FR    | F6      | SRS 1.4 problem statement (lost slots); BG2, BG3                                                                                                             | `P-AcceptOffer`, `P-Confirm`, `P-Login`                               | Opening Accept redirects to the University login. The held patient accepts within 15 minutes: the booking is confirmed and the entry deleted. Another user opening the link, or a patient who would exceed the BR-07 limits, is refused with the reason.                                                                                                          |
| **R21** | new      | FR    | F6      | SRS 1.4 problem statement (lost slots); BG2, BG3                                                                                                             | `P-SimulateTime`, `P-SlotRelease`                                     | Advance the simulated clock by 16 minutes without acceptance: the hold ends and the slot goes to the next matching entry; with no further entry it becomes available immediately. The first patient is not offered that slot again.                                                                                                                               |
| **R23** | new      | FR    | F1      | In Scope ("... canceling appointments"); BG1, BG3                                                                                                            | `P-MyAppointments`, `P-CancelConfirm`                                 | Cancelling 1 minute before the start time succeeds, and with no matching waitlist entry the slot becomes available instantly (R18). Cancelling after the start time is refused.                                                                                                                                                                                   |
| **R24** | new      | FR    | F2      | In Scope ("Sending appointment reminders"); BG2                                                                                                              | `P-ReminderEmail`                                                     | A rescheduled appointment cancels both scheduled emails and schedules two new ones for the new start time. A cancelled appointment sends no further reminders.                                                                                                                                                                                                    |
| **R25** | new      | FR    | F2      | In Scope ("Sending appointment reminders"); BG2                                                                                                              | `P-ReminderEmail`, `P-Login`, `P-CancelConfirm`                       | Clicking Cancel without logging in opens the login screen, followed by the R23 cancel screen.                                                                                                                                                                                                                                                                     |
| **R26** | new      | FR    | F5      | Context (MediDesk is where clinicians "manage their calendars"); Left Open ("How ClinicBook and MediDesk exchange data")                                     | `P-Conflict`                                                          | Block in MediDesk a time slot that is booked in ClinicBook: the booking remains and reception is notified (TBD-06). The same applies to a slot held for a waitlist offer (R18).                                                                                                                                                                                   |
| **R27** | new      | FR    | F5      | Left Open ("How ClinicBook and MediDesk exchange data")                                                                                                      | `P-SyncError`                                                         | On reconnect the error is cleared and the pending changes are applied in the order they occurred.                                                                                                                                                                                                                                                                 |

**Coverage check:** 26 requirement IDs (R01 to R27; R22 is unused). 23 are active (20 FR, 2 NFR, 1 C) across the 5 active features F1, F2, F3, F5 and F6 (F1: 4, F2: 5, F3: 3, F5: 5, F6: 6). 3 are deleted (R10 to R12, F4). Each requirement appears once.

The following table identifies all the prototype IDs mentioned in the traceability matrix above and provides a description of the screen, view, or simulation control in the ClinicBook prototype.

|Prototype ID|Referenced By|Description|
|:--|:--|:--|
|`P-Book`|R01|Appointment booking form where eligible users choose the appointment type and book the appointment.|
|`P-Slots`|R01|Available time slots display where time slots available within the BR-07 booking window are shown (free/occupied only for other patient slots).|
|`P-Confirm`|R01, R20|Booking confirmation page with date, time, appointment type, and booking number.|
|`P-MyAppointments`|R02, R23|Patient view of upcoming and past appointments with reschedule and cancellation options.|
|`P-Reschedule`|R02|Rescheduling page where only the available time slots of the same appointment type are shown.|
|`P-CancelConfirm`|R23, R25|Cancellation confirmation page that frees the booked slot when confirmed.|
|`P-Login`|R03, R20, R25|University single sign-on page redirect and login page.|
|`P-ReminderEmail`|R04, R05, R09, R24, R25|Simulated appointment reminder email where only the neutral fields (BR-08) and Confirm and Cancel links are displayed.|
|`P-Confirmed`|R05, R09|Unauthenticated attendance confirmation page where only the neutral fields (BR-08) are shown.|
|`P-SendLog`|R06|Simulated mail send log where the scheduled and actual dispatch times are compared.|
|`P-RoleSwitcher`|R07|Prototype control to switch between the five user roles (patient, receptionist, general physician, nurse, psychologist).|
|`P-Schedule`|R07|Schedule view for staff and clinicians based on the current role's permission (BR-01).|
|`P-AccessDenied`|R07|Message showing access denial for a forbidden operation or view (BR-01, BR-02).|
|`P-EncryptionStatus`|R08|Status configuration view demonstrating the implementation of data storage and transmission encryption (TBD-01).|
|`P-SimulateTime`|R21|Control allowing simulation of advancement of system time beyond the BR-10 hold duration (15 min), so that a hold expiry can be demonstrated.|
|`P-Sync`|R13|Two-way synchronization view of MediDesk system that demonstrates availability and booking updates.|
|`P-Conflict`|R14, R26|Slot conflict simulation where MediDesk overrides the availability but keeps the booking and warns the receptionist.|
|`P-SyncError`|R15, R27|Synchronization failure simulation that shows the BR-09 retry counter, receptionist error banner, and recovery on reconnect.|
|`P-WaitlistJoin`|R16, R17|Page to join the waitlist for an appointment type and date range (refused while a free slot exists or at the BR-10 maximum) and to delete active entries; receptionists can act for a patient.|
|`P-SlotRelease`|R18, R21|Simulation of a released slot showing the hold, the countdown, the choice of the earliest eligible entry, the 2-hour lead-time rule and the return to general availability.|
|`P-OfferEmail`|R09, R19|Simulated waitlist offer e-mail with only the neutral fields (BR-08) and the Accept link.|
|`P-AcceptOffer`|R20|Accept page: requires the University login, books the held slot or refuses with the reason.|

---

## Appendix A: Glossary

Table A-1 contains the list of acronyms that appear in this document. Table A-2 contains the definitions for terms that may be ambiguous. The values (time, limit, window) are not repeated in this table, and the definition refers to the Business Rule that owns it.

**Table A-1: Acronym List**

|**Acronym**|**Definition**|
|:--|:--|
|BG|Business Goal, number BG1 to BG4 in the case description|
|BR|Business Rule (Section 5.5)|
|C|Constraint, requirement class|
|DPO|Data Protection Officer|
|F1 to F6|System Features 1 to 6 (Section 4); F4 removed in Itr2|
|FR|Functional Requirement, requirement class|
|NFR|Non-Functional Requirement, requirement class|
|PDRE|Principle-Driven Requirements Engineering|
|R01 to R27|The numbered requirements in this SRS|
|SRS|Software Requirements Specification|
|SSO|Single Sign-On|
|TBD|To Be Determined (tracked in Appendix C)|
|UHC|University Health Center|

**Table A-2: Glossary of Terms**

|**Term**|**Definition**|
|---|---|
|**All / Own / None**|Three different access levels employed in BR-01 and BR-02. All gives access to all appointments in the database, Own restricts access to appointments associated with that particular user only, and None denies access altogether.|
|**Appointment**|A booked slot that pairs one patient with one clinician for a particular appointment type.|
|**Appointment type**|One of the three types of visits available at UHC: general consultation, nurse appointment, or counselling session (listed in BR-07).|
|**Availability**|Whether a slot is free or taken, synchronised between ClinicBook and MediDesk according to F5.|
|**Booking window**|The earliest and latest time before the start of a slot at which it can be booked (BR-07).|
|**Clinician**|A general physician, the nurse or the psychologist of the UHC.|
|**ClinicBook**|Online appointment booking system described in this SRS.|
|**Confirm attendance**|An optional response from the patient, through the link in the 48-hour reminder, saying they will come (R05). This response does not create any new appointment but confirms the already booked one.|
|**Counselling session**|A short-term counselling appointment with the psychologist (BR-07). Even the booking of such an event is considered sensitive information in terms of BR-01.|
|**Free / taken**|The only status that is visible to patients for booking events belonging to other people according to the BR-01 exception.|
|**General physician**|UHC Medical Doctor, used throughout the document in lieu of the broader term "doctor."|
|**Hold**|A slot kept for one waitlist entry for the BR-10 hold duration after it was released. It is shown as taken to all other users (R18).|
|**MediDesk**|Practice management software the UHC already uses for medical records and clinician scheduling.|
|**Neutral fields**|The only booking information that can be included in reminders, confirmation messages, and waitlist offers: date, time, UHC location, and booking number (BR-08).|
|**Patient**|Any enrolled student or university employee who uses the ClinicBook to schedule appointments.|
|**Propagation time**|The longest time delay allowed before any change done in one system reflects in the other (BR-09).|
|**Prototype ID (P-…)**|A short code referring to the screen or demo action in the prototype which illustrates a requirement (described in Section 6).|
|**Receptionist**|Staff members working in the front-desk of the UHC, responsible for scheduling appointments and acting on behalf of patients (BR-02).|
|**Reschedule**|Rescheduling of the current booking to another available slot within the same appointment type (R02).|
|**Role**|One of five user roles and associated permissions: patient, receptionist, general physician, nurse, and psychologist.|
|**Slot**|A single unit of a bookable time within the schedule of a clinician, based on the appointment type (BR-07).|
|**Synchronisation**|Data transfer between ClinicBook and MediDesk in both directions (F5).|
|**University account**|Existing account of a user in the university, used for logging in to ClinicBook via single sign-on (R03).|
|**Waitlist**|The ordered list of waitlist entries for released slots (F6).|
|**Waitlist entry**|A patient's request for a slot of one appointment type within a date range, created when no free slot exists (R16, BR-10).|
|**Waitlist offer**|The e-mail sent to the patient whose entry got a hold, containing the neutral fields and an Accept link (R19).|

---

## Appendix B: Analysis Models

Shows the states an appointment passes through, including the hold created by F6. Time frames and durations come from the Business Rules, not from this diagram.

![Appointment State Diagram](images/appointment-state-diagram.png)

- Cancelling or rescheduling releases the slot, which is handled by R18 (hold for a waitlist entry, or available immediately). A hold is a provisional booking: it becomes Booked when the offer is accepted (R20) and ends when it expires (R21).
- Booking, rescheduling, cancelling and holds are sent to MediDesk (R13). Waitlist entries stay in ClinicBook (BR-09).
- Reminders (R04) are sent while the appointment is Booked or Confirmed, and withdrawn on Cancelled and on reschedule (R24).

---

## Appendix C: To Be Determined List

|**ID**|**Description**|**Owner**|**Referenced By**|
|---|---|---|---|
|**TBD-01**|Verify that the cryptography baseline for encryption of booking records in motion and at rest is approved by University IT.|Mr. Felix Wagner (University IT)|R08, Section 2.7, Section 5.3|
|**TBD-02**|Withdrawn in Itr2: no-show retention no longer applies because F4 was removed. Retention of waitlist entries is covered by TBD-12.|n/a|none|
|**TBD-03**|Verify that the reception and clinician staff members have accounts at the University for single sign-on. The scenario mentions login requirements only for patients.|Mr. Felix Wagner (University IT)|R03, Section 2.7|
|**TBD-04**|Verify how MediDesk communicates its calendar (type of interface, protocol, authentication), whether it can push updates or needs polling, and how the existing appointments get imported into ClinicBook.|Mr. Felix Wagner (University IT)|BR-09, Section 2.7, Section 3.3, Section 3.4, Section 6|
|**TBD-05**|Verify what can be provided to MediDesk for each booking (identifiable information about the patient, type of appointment, assigned clinician), especially for counselling appointments.|Mr. Tobias Brandt (University DPO)|BR-01, BR-09, Section 2.7|
|**TBD-06**|Confirm what occurs when MediDesk blocks a slot that has been booked by ClinicBook (this is the rule in R26, which is only a suggestion).|Dr. Miriam Kessler (Head of UHC)|R26, Section 2.7|
|**TBD-07**|Confirm the supported browsers and the hosting environment for ClinicBook.|Mr. Felix Wagner (University IT)|Section 2.4|
|**TBD-08**|Confirm the budget and deadline amounts for this project (these are not specified in the case).|Dr. Miriam Kessler (Head of UHC)|Section 2.5, Section 6|
|**TBD-09**|Confirm the relevant data protection legislation and the privacy policy of the university that applies to ClinicBook (the GDPR is expected).|Mr. Tobias Brandt (University DPO)|Section 5.3, Section 6|
|**TBD-10**|Confirm patient volume requirements, busy times, and acceptable response time requirements.|Dr. Miriam Kessler (Head of UHC)|Section 2.7, Section 5.1, Section 5.4|
|**TBD-11**|Confirm the single sign-on protocol and its attributes (for example, how user roles are determined) and how ClinicBook sends emails to the University mail server.|Mr. Felix Wagner (University IT)|Section 2.7, Section 3.3, Section 3.4|
|**TBD-12**|Confirm the waitlist parameters assumed in BR-10 (maximum active entries, hold duration, minimum lead time) and how long waitlist entries may be kept after they end.|Dr. Miriam Kessler (Head of UHC); retention: Mr. Tobias Brandt (University DPO)|BR-10, R16, R18, R21, Section 2.7, Section 5.3, Section 6|
|**TBD-13**|Confirm which general physicians are paired with which nurse, who maintains the pairing and how ClinicBook receives it (from MediDesk or entered by reception).|Dr. Miriam Kessler (Head of UHC)|BR-01, BR-07, Section 2.7|
