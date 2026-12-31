#!/bin/bash
# Redraws Nan. Set BLENDER to your own copy if it is not on the PATH.
cd "$(dirname "$0")"; for m in ${@:-happy asleep cross}; do "${BLENDER:-blender}" --background --factory-startup --python-exit-code 1 --python nan.py -- $m "$PWD/out/$m.png" ${SIZE:-900} || exit 1; done
