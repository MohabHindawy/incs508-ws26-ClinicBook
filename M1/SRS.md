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
Patients (enrolled students and university staff) use ClinicBook to find a free slot and book, reschedule or cancel their own appointments so they don't have to phone reception. That's the primary way the project delivers on BG1 and BG3.

Priority: High (Benefit 9, Penalty 9, Cost 6, Risk 5)

There are three types of appointment: a general doctor's consultation (15 mins), a nurse's appointment (15 mins) and a counselling session with the psychologist (50 mins). The UHC is open Monday to Friday from 08:00 to 16:00. The final 15 minute slot begins at 15:45 and the final counselling slot at 15:10. You can book a slot from 1 hour before it starts up to 14 days in advance, or up to 28 days in advance for a counselling appointment. You can have a maximum of 2 future appointments and only one of those can be a counselling appointment. Appointments can be rescheduled or cancelled online up to the time of the appointment. F4 defines what is considered a late cancellation and what happens as a result.

ClinicBook is in German and English. The patient selects their language in their profile and that language is used throughout the system, including the F2 reminders. For planning purposes we have a target of 15,000 students and 2,500 staff. The demand is highest on Monday mornings, in the first four weeks of each semester and during flu season (Nov-Feb). Section 5 sets the measurable targets for that peak demand.

Availability in line with MediDesk is covered by F5, what the receptionist and clinicians can see via F3 and the impact of a late cancellation via F4.

#### 4.1.2 Stimulus/Response Sequences
<!-- List user actions and corresponding system responses for this feature. --> 
- The patient opens ClinicBook and is sent to the University login (R03).
- The patient selects 'Book appointment' and then selects an appointment type. The system then displays the available slots of that type within the booking window.
- The patient selects a slot and confirms. The system then books the appointment and displays a confirmation with the date, time, type and booking number.
- The patient goes to 'My Appointments' and selects 'Reschedule'. The system then displays free slots of the same type. When the patient selects one of those, the system will move the booking and free up the original slot.
- The patient selects 'Cancel' from either 'My Appointments' or from the link in the reminder (R05). The system then prompts for confirmation and upon this the appointment is cancelled and the slot is released.
#### 4.1.3 Functional Requirements
<!-- Itemize detailed, testable functional requirements using unique IDs and TBD where pending. -->

- **R01:** The system shall allow a logged in patient to view free slots and book one appointment of the type general consultation, nurse appointment or counselling session. The slot must be at least 1 hour and no more than 14 days (28 days for counselling) after the time of booking and must fall within opening hours. The booking is only permitted if the patient would not thereby have more than 2 future appointments or more than 1 future counselling session.
Classification: FR
Case trace: In Scope "Booking ... appointments" and "Viewing available appointment slots"; BG1, BG3
Prototype trace: P-Book, P-Slots, P-Confirm
Test: booking a counselling session 27 days in advance works. Booking a general consultation 15 days in advance is refused, as is booking in for a slot that starts in 30 minutes. A third future appointment is rejected and so is a second future counselling session.
- **R02:** The system shall allow a logged in patient to reschedule their own appointment to another free slot of the same type or to cancel it at any time prior to the start time of the appointment. The slot which has been freed up shall be available for booking immediately.
Classification: FR
Case trace: In Scope "changing, and canceling appointments"; BG1, BG3
Prototype trace: P-MyAppointments, P-Reschedule, P-CancelConfirm
Test: cancelling 1 minute before the start time works and the slot appears as free immediately. Cancelling after the start time is rejected. Rescheduling a nurse appointment only gives you nurse slots.

- **R03:** Patients shall log into ClinicBook via their existing University account (single sign-on). ClinicBook shall not create or store patient passwords of its own and a person without an active University account shall not be able to log in.
Classification: C
Case trace: Known Constraint "Patients must log in using their existing university account"
Prototype trace: P-Login
Test: Opening ClinicBook redirects to the university SSO page. A deactivated test account is rejected. The database has no password field for patients.
### 4.2 System Feature 2: Appointment Reminders

#### 4.2.1 Description and Priority
<!-- Provide a brief feature summary and priority level/ratings. -->
ClinicBook reminds patients of their upcoming appointments and enables them to confirm that they will be attending, thus minimising the number of booked slots that go unattended. That's the primary way in which the project achieves BG2.

Priority: High (Benefit 8, Penalty 7, Cost 3, Risk 3)

Reminders are sent via email to the patient's university address. Every patient already has one and unlike SMS there's no cost per message (which is important with a fixed budget).

The first reminder is dispatched 48 hours prior to the appointment and the second 3 hours prior. If the time for a reminder has already passed when the appointment is booked then that reminder is simply not sent. The first reminder contains a 'Confirm attendance' link and a 'Cancel' link. Confirming is optional. The reminders are in the language the patient selected under F1.

Cancelling (even if the patient has started from a reminder) is F1 (R02). The rule that reminders must not contain any health information is F3 and what happens when the patient doesn't turn up is F4.

#### 4.2.2 Stimulus/Response Sequences
<!-- List user actions and corresponding system responses for this feature. -->
- An appointment is 48 hours away. The system sends the first reminder email with the date, time, appointment type, location, and the Confirm and Cancel links.
- The patient clicks "Confirm attendance". The system marks the appointment as confirmed and shows a confirmation page.
- The patient clicks "Cancel". The system asks them to log in (R03) and then opens the cancellation step from R02.
- The appointment is 3 hours away. The system sends the second reminder email, without links.
- The appointment is rescheduled or cancelled. The system withdraws any reminders still pending for the old time,and after a reschedule it schedules new ones for the new time.

#### 4.2.3 Functional Requirements
<!-- Itemize detailed, testable functional requirements using unique IDs and TBD where pending. -->

- **R04:** The system shall send a reminder email to the patient's university email address 48 hours and 3 hours prior to each booked appointment in the patient's preferred language. Any reminder whose send time has already passed at the time of the appointment being booked will be omitted. If an appointment is cancelled or rescheduled the system shall remove or reschedule the relevant pending reminder.
Classification: FR
Case trace: In Scope "Sending appointment reminders"; BG2
Prototype trace: P-ReminderEmail
Test: An appointment booked 5 days in advance gets two emails, one at 48 hours and one at 3 hours. An appointment booked 24 hours in advance only gets the 3-hour email. Rescheduling will result in both of the reminder emails being removed. A patient who has selected English will receive the email in English.

- **R05:** The 48 hour reminder shall contain a single use 'Confirm attendance' link and a 'Cancel' link. Use of the 'Confirm attendance' link prior to the start of the appointment will result in the appointment being confirmed without the patient needing to log in. The 'Cancel' link shall lead to the cancellation function in R02.
Classification: FR
Case trace: In Scope "Sending appointment reminders"; BG2
Prototype trace: P-ReminderEmail, P-Confirmed
Test: Clicking Confirm will confirm the appointment. Clicking the same link again does nothing. Clicking it after the start time will be refused. Clicking Cancel whilst logged out will first display the login page, then the R02 cancel screen.

- **R06:**  At least 99% of the reminder emails in a calendar month must be delivered to the University mail server within 10 minutes of their scheduled send time.
Classification: NFR
Case trace: BG2 (a reminder that arrives late cannot prevent a missed appointment)
Prototype trace: None (back-end behaviour, checked in the send log)
Test: Compare the scheduled and actual send times in the mail log over a one month period or in a load test of 1,000 reminders. The requirement will fail if less than 99% of the messages go out within 10 minutes.


### 4.3 System Feature 3: Role-Based Data Visibility

#### 4.3.1 Description and Priority
**Priority: High**
Role-based data visibility that regulates the appointment and patient information which the particular user group (patient, receptionist, general physician, nurse, and psychologist) can access or change within the application, encrypts all the stored and communicated booking information, and removes any identifiable or health care information from outgoing reminders (F2) or no-show warnings (F4).

#### 4.3.2 Stimulus/Response Sequences
**Stimulus 1:** The authenticated user requests to view the booking details for which he/she is authorized to view per BR-01 (Section 5.5).

**Response:** The system fetches the encrypted booking and displays data only from those data fields which are accessible to the user’s role.

**Stimulus 2:** The authenticated user tries to view the data field or perform any action (booking, rescheduling, cancellation, or arrival marking), which is not allowed for the user’s role according to BR-01 or BR-02 (Section 5.5).

**Response:** The system prevents the operation and displays an access denied message to the user.

**Stimulus 3:** Triggering of feature F2 results in the generation of an outbound appointment reminder for an existing booking.

**Response:** The system removes the identity information of the patient, patient contacts, appointment type, assigned clinician, and no-show history from the message and sends only neutral booking fields specified by F2 *(to be replaced by actual fields when F2 is done)*.

#### 4.3.3 Functional Requirements

- **R07 \[FR]:** The system must restrict access to the views and actions associated with a given role in the Data Visibility Matrix (BR-01, Section 5.5) and Role Actions Matrix (BR-02, 5.5) and deny any unauthorized access request and display an access denied message to the user.
- **R08 \[NFR]:** The system must encrypt all booking records stored and transmitted that contain patient identity, patient contact, appointment type, assigned clinician, and no-show history according to the University IT cryptographic baseline (TBD-01, Appendix C).
- **R09 \[FR]:** The system must ensure that patient identity, patient contact, appointment type, assigned clinician, and no-show history are not visible in any reminder about appointments or no-show warnings, showing only the neutral booking fields specified in \[F2-REQ].


### 4.4 System Feature 4: No-Show and Late-Cancellation Handling

#### 4.4.1 Description and Priority
**Priority: Medium**
No-show and late canceling manages how no-show or late cancellation occurs, keeps a track record of attendance for the patient (corrections within the BR-06 correction time frame), and sends a neutral warning message to the patient on no-show. Attendance status stays internal to ClinicBook and is not communicated to MediDesk.
#### 4.4.2 Stimulus/Response Sequences
**Stimulus 1:** The time elapsed since an appointment's scheduled starting point is greater than the BR-03 value (Section 5.5), and the receptionist did not mark the patient's arrival.

**Response:** The system will record a no-show into the attendance history of the patient and send a neutral missed appointment warning via the notification channel specified in \[F2-REQ] according to R09.

**Stimulus 2:** A patient cancels or reschedules his/her appointment during the BR-04 time frame (Section 5.5).

**Response:** The system will record a late cancellation into the attendance history of the patient and will not send a warning.

**Stimulus 3:** The receptionist marks the arrival of an appointment which is already recorded as a no-show.

**Response:** If it takes place within the BR-06 correction time frame (Section 5.5), the system will remove the no-show status from the appointment, mark it as arrived, and leave all previously sent warnings intact. If the action was performed after the BR-06 correction time frame, the system will refuse the change and show the user a notification on the screen saying that the correction time frame has expired.
#### 4.4.3 Functional Requirements

- **R10 \[FR]:** The system must register an appointment as a no-show in the attendance history of the patient if the receptionist has not marked the arrival in the BR-03 time frame (Section 5.5), and as a late cancellation if a patient has canceled or rescheduled an appointment in the BR-04 time frame (Section 5.5) except cancellations and reschedulings performed by clinical and reception roles (BR-02, Section 5.5).
- **R11 \[FR]:** If a receptionist (BR-02, Section 5.5) marks the arrival of an appointment registered as a no-show in the BR-06 correction time frame (Section 5.5), the system must remove the no-show from the attendance history of the patient and register this appointment as arrived without withdrawing any previously issued warnings, attempts made after the BR-06 correction time frame must be declined with an on-screen message saying that the correction time frame has expired.
- **R12 \[FR]:** Upon recording a no-show, the system must issue a neutral missed-appointment warning to the patient using the notification channel specified in F2 in compliance with R09, and must not issue warnings for late cancellations.

### 4.5 System Feature 5: MediDesk Synchronization

#### 4.5.1 Description and Priority
 - Clinic book exchanges appointment and availability information with medidesk, it will keep info , handle problems and will retry if synchronization fails , I give it a priority high because it prevents double bookings and ensures that the patient could see the availability of the appointment. 


#### 4.5.2 Stimulus/Response Sequences
- Seq 1:successfull synchronization:
   * an appointment or availability slot is changed
   * clinicbook synchronizes the change with medidesk.
   * Both systems show updated information
     
- Seq 2:Conflict
   * clinicbook and medidesk have different availability information
   * Clinicbook detects conflicts
   * clinicbook uses medidesk's information
   * clinicbook updates its own information
 
- Seq 3: Synchronisation failure
  * clinic book tries to synchrnoize with medidesk
  * the synchronization fails
  * clinicbook retires 3 times
  * clinicbook shows error to reception staff if it still fails
  * when the connection is returned , the error is cleared and synchronization continues

  
 

#### 4.5.3 Functional Requirements


- **R13:** Appointment and availability synchronization
  - Classification :FR
  - clinicbook synchronizes appointments and available time slots within 60 seconds
  - Case Trace: clinic book must work with medidesk and support appointment booking
  - Prototype trace: shows appointment and availability updates between clinic book and medidesk
    
    
- **R14:** conflict handling 
  - Classifacation:FR
  - if clinicboook and medidesk have different availability information , clinicbook uses medidesk's information and updates its own data
  - case trace: medidesk is the system used by clinicians to manage their calendars.
  - prototype trace:the prototype shall show a conflict and how clinicbook updates its availability to be like medidesk
 
     
- **R15:** Synchronization failures 
  - Classifacation:NFR
  - if synchronization fails , clinic book shall retry at least 3 times with 1 min between each try , and shows an error message to reception until it succeeds.
  - case trace: requires clinicbook to work with medidesk but does not specify how synchronization failures should be handled
  - prototype trace:the prototype shall show a synchronization failure , retry attempt , and a successful synchronization after the connection is restored 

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
