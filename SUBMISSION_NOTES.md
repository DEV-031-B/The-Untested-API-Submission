Submission Notes

Thoughts and Next Steps

Auth & Permissions
There's no auth right now. Anyone can mutate any task. Real versions will probably need a user id attached to the requests.

Store Concurrency
The array gets modified in place. Without locking, having two deletes hit the exact same record at the same exact time would probably be weird.

Long Fields
A 50 MB string could get passed in as the title right now because the validators only check types, not sizes. Need to add character limits to the validation utility.

Assigning Dones
Right now you can re-assign tasks that are already done. Not sure if that hurts anything (could be good for auditing) but it might need a restriction later.

Bugs Found During Setup
- The priority reset was sneaky. I wouldn't have noticed it without testing if it kept my high priority flag.
- The pagination offset issue is pretty common, glad it was caught.
- Notice the readme states "pending | in-progress | completed" but the actual code works with "todo | in_progress | done".
