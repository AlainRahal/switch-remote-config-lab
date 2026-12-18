# Architecture — Switch Remote Config Lab

Separates **Template Generation** (`buildPortConfig`) from **Transport & Safety Gate** (`planSwitchControlSession`), ensuring all remote or LAN switch changes pass dry-run validation and OOB rollback checks before execution.
