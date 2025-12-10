# Dev Container configuration

## User Script

If you want to perform additional initialization in the Dev Container,  
create a file named post-create-user.sh in this directory and make it executable.

```sh
cd .devcontainer
touch post-create-user.sh
chmod +x post-create-user.sh
vi post-create-user.sh # -> Edit script content
```

The script will be executed at the end of the container creation process,  
with the current directory set to the workspace root.
