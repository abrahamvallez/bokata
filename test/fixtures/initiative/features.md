<!-- Initiative: Clip Coach | Date: 2026-11-16 | Source: pitch.md -->

# Clip Coach — Features

## Features Backbone

### Features Map

#### Feature: Coach reviews a clip
<!-- ID: CC-FEAT-001 -->
**Purpose:** The coach watches a match clip and marks what happened.

##### User Task: Pick a clip
<!-- Task ID: CC-TASK-001 -->
The coach chooses one clip from the library.

###### Requirement: The library lists clips
The system SHALL list every uploaded clip.

##### User Task: Mark a moment
<!-- Task ID: CC-TASK-002 -->
The coach pins a note on the timeline.

##### System Task 1.1: Expire old clips
**Trigger:** a clip is older than 90 days
The system archives it.

**Appetite:** → 01-skeleton · next: F1-a Ana sees the clip title

#### Feature: Coach shares feedback
<!-- ID: CC-FEAT-002 -->
**Purpose:** The coach sends the marked clip to a player.

##### User Task: Share the clip
<!-- Task ID: CC-TASK-003 -->
The coach copies a link.

**Appetite:** not sliced yet
